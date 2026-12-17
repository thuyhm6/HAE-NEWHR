import { formatDate } from '@angular/common';
import { Component, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzTreeNodeOptions } from 'ng-zorro-antd/core/tree';
import { NzTreeSelectModule } from 'ng-zorro-antd/tree-select';

import { I18nService } from '../../../../i18n/i18n.service';
import { EmpSearchInputComponent } from '../../../../shared/emp-search-input/emp-search-input.component';
import { EmpSearchRow } from '../../../../shared/emp-search-input/emp-search-input.service';
import { parseDdMmYyyy } from '../../../../shared/ess-list-utils';
import { buildDeptTree } from '../../contract/contract-info.util';
import { AttendanceExForBatchService, AuthorizedDeptNode, SyCodeOption } from '../../../ess/attendance-ex-for-batch/attendance-ex-for-batch.service';
import { INFO_RECORD_FORMS, InfoRecordKind, RecordField, RecordFormConfig } from './info-record.config';
import { ESS_FILE_DOWNLOAD_URL, InfoRecord, InfoSearchService } from './info-search.service';

/**
 * Modal Thêm / Sửa bản ghi dùng chung cho các trang tra cứu /hrm/empinfo/*Search (info-search, ForeignLanguageSearch). Form dựng theo cấu hình INFO_RECORD_FORMS[kind]. Trang cha gọi openAdd() / openEdit(recordNo)
 * qua viewChild và nghe (saved) để tra cứu lại.
 * Trang hồ sơ /hrm/empinfo/viewPersonalInfo dùng 1 modal cho mọi phần: openEdit(recordNo, kind).
 *
 * ID phần tử: tiền tố idPrefix (vd. "eis-family") + "-rec-<field>".
 */
@Component({
  selector: 'app-info-record-modal',
  standalone: true,
  imports: [
    FormsModule,
    EmpSearchInputComponent,
    NzButtonModule,
    NzCheckboxModule,
    NzDatePickerModule,
    NzIconModule,
    NzInputModule,
    NzModalModule,
    NzSelectModule,
    NzSpinModule,
    NzTreeSelectModule,
  ],
  templateUrl: './info-record-modal.component.html',
  // Ô chiếm trọn dòng (full) luôn bắt đầu dòng mới trong lưới 2 cặp nhãn/ô.
  styles: ['.eis-rec-row-start { grid-column: 1; }'],
})
export class InfoRecordModalComponent {
  private readonly service = inject(InfoSearchService);
  private readonly codeService = inject(AttendanceExForBatchService);
  private readonly message = inject(NzMessageService);
  protected readonly i18n = inject(I18nService);

  readonly kind = input.required<InfoRecordKind>();
  /** Tiền tố id phần tử HTML của trang cha. */
  readonly idPrefix = input.required<string>();
  /** Bắn ra sau khi lưu thành công. */
  readonly saved = output<string>();

  protected readonly fileUrl = ESS_FILE_DOWNLOAD_URL;
  /** Loại truyền qua openEdit(recordNo, kind) - ưu tiên hơn input kind. */
  private readonly kindOverride = signal<InfoRecordKind | null>(null);
  private readonly activeKind = computed<InfoRecordKind>(() => this.kindOverride() ?? this.kind());
  protected readonly cfg = computed<RecordFormConfig>(() => INFO_RECORD_FORMS[this.activeKind()]);
  protected readonly p = computed(() => `${this.idPrefix()}-rec`);

  protected readonly visible = signal(false);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly form = signal<InfoRecord>({ kind: '' });
  /** Giá trị Date của các ô ngày (nz-date-picker) - đổi sang chuỗi khi lưu. */
  protected readonly dates = signal<Partial<Record<keyof InfoRecord, Date | null>>>({});
  protected readonly empKeyword = signal('');
  protected readonly file = signal<File | null>(null);
  /** Danh mục mã theo field. */
  protected readonly options = signal<Partial<Record<keyof InfoRecord, SyCodeOption[]>>>({});
  protected readonly isEdit = computed(() => !!this.form().recordNo);

  /** Cây phòng ban được phân quyền (field type 'dept'). */
  protected readonly deptNodes = signal<NzTreeNodeOptions[]>([]);

  /** Danh mục đã tải, theo SY_CODE cha. */
  private readonly codeCache = new Map<string, SyCodeOption[]>();
  private deptList: AuthorizedDeptNode[] | null = null;

  protected readonly title = computed(() => {
    const action = this.isEdit() ? this.i18n.t('common.edit', 'Sửa') : this.i18n.t('common.addNew', 'Thêm mới');
    const c = this.cfg().title;
    return `${action} - ${this.i18n.t(c.key, c.fallback)}`;
  });

  // ================= Mở / đóng =================

  async openAdd(): Promise<void> {
    this.kindOverride.set(null);
    this.reset({ kind: this.activeKind(), recordNo: null });
    this.visible.set(true);
    await this.loadCodes();
  }

  async openEdit(recordNo: string | undefined | null, kind?: InfoRecordKind): Promise<void> {
    if (!recordNo) return;
    this.kindOverride.set(kind ?? null);
    this.reset({ kind: this.activeKind(), recordNo });
    this.visible.set(true);
    this.loading.set(true);
    try {
      await this.loadCodes();
      const rec = await this.service.getRecord(this.activeKind(), recordNo);
      this.applyRecord(rec);
      await Promise.all([this.loadDependentCodes(rec), this.loadDepts(rec)]);
      this.addCurrentOptions(rec);
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
      this.visible.set(false);
    } finally {
      this.loading.set(false);
    }
  }

  protected close(): void {
    this.visible.set(false);
  }

  private reset(rec: InfoRecord): void {
    this.form.set(rec);
    this.dates.set({});
    this.empKeyword.set('');
    this.file.set(null);
  }

  private applyRecord(rec: InfoRecord): void {
    const dates: Partial<Record<keyof InfoRecord, Date | null>> = {};
    for (const f of this.cfg().fields) {
      if (this.isDateField(f)) {
        dates[f.key] = this.parse(rec[f.key] as string | undefined, f.type);
      }
    }
    this.form.set({ ...rec, kind: this.activeKind() });
    this.dates.set(dates);
    this.empKeyword.set(rec.empId ?? '');
  }

  // ================= Danh mục =================

  private async loadCodes(): Promise<void> {
    const result: Partial<Record<keyof InfoRecord, SyCodeOption[]>> = {};
    await Promise.all(
      this.cfg().fields.map(async (f) => {
        if (f.type !== 'code' || !f.parentCode) return;
        result[f.key] = await this.codesOf(f.parentCode);
      }),
    );
    this.options.set(result);
  }

  /** Danh mục theo SY_CODE cha, có cache (lỗi thì không cache để lần mở sau tải lại). */
  private async codesOf(parentCode: string): Promise<SyCodeOption[]> {
    const cached = this.codeCache.get(parentCode);
    if (cached) return cached;
    try {
      const list = (await this.codeService.getCodeList(parentCode)) ?? [];
      this.codeCache.set(parentCode, list);
      return list;
    } catch {
      return [];
    }
  }

  private async dependentOptions(f: RecordField, parentValue: string): Promise<SyCodeOption[]> {
    if (f.source === 'payStep') {
      if (!parentValue) return [];
      const steps = await this.service.getPayStepList(parentValue).catch(() => []);
      return (steps ?? []).map((s) => ({ codeNo: s.payStep, codeName: s.payStepName }));
    }
    const parentCode = f.parentOf ? f.parentOf(parentValue) : parentValue;
    return parentCode ? this.codesOf(parentCode) : [];
  }

  private async loadDependentCodes(rec: InfoRecord): Promise<void> {
    await Promise.all(
      this.cfg().fields.map(async (f) => {
        if (!f.dependsOn) return;
        const list = await this.dependentOptions(f, (rec[f.dependsOn] as string | undefined) ?? '');
        this.options.update((o) => ({ ...o, [f.key]: list }));
      }),
    );
  }

  /** Field cha đổi giá trị: xóa giá trị các field phụ thuộc (và field phụ thuộc tiếp theo) rồi nạp lại danh mục. */
  private async onParentChanged(parentKey: keyof InfoRecord): Promise<void> {
    await Promise.all(
      this.cfg().fields.map(async (f) => {
        if (f.dependsOn !== parentKey) return;
        this.form.update((r) => ({ ...r, [f.key]: '' }));
        this.options.update((o) => ({ ...o, [f.key]: [] }));
        const parentValue = (this.form()[parentKey] as string | undefined) ?? '';
        const children = this.onParentChanged(f.key);
        const list = await this.dependentOptions(f, parentValue);
        await children;
        // Người dùng đổi tiếp trong lúc chờ: bỏ kết quả cũ.
        if (((this.form()[parentKey] as string | undefined) ?? '') === parentValue) {
          this.options.update((o) => ({ ...o, [f.key]: list }));
        }
      }),
    );
  }

  private async loadDepts(rec: InfoRecord): Promise<void> {
    const fields = this.cfg().fields.filter((f) => f.type === 'dept');
    if (!fields.length) return;
    this.deptList ??= (await this.codeService.getAuthorizedDepartments().catch(() => null)) ?? null;
    const nodes = buildDeptTree(this.deptList ?? []);
    const known = new Set((this.deptList ?? []).map((d) => d.id));
    // Phòng ban hiện tại ngoài phạm vi được phân quyền / đã ngừng dùng: vẫn phải hiện tên, không thành ô trống.
    for (const f of fields) {
      const id = rec[f.key] as string | undefined;
      if (!id || known.has(id)) continue;
      known.add(id);
      nodes.unshift({ key: id, title: (f.nameKey && (rec[f.nameKey] as string | undefined)) || id, isLeaf: true });
    }
    this.deptNodes.set(nodes);
  }

  /** Giá trị hiện tại không còn trong danh mục: thêm vào danh sách chọn để hiện đúng tên. */
  private addCurrentOptions(rec: InfoRecord): void {
    this.options.update((o) => {
      const next = { ...o };
      for (const f of this.cfg().fields) {
        const code = rec[f.key] as string | undefined;
        if (f.type !== 'code' || !f.nameKey || !code) continue;
        const list = next[f.key] ?? [];
        if (list.some((x) => x.codeNo === code)) continue;
        next[f.key] = [{ codeNo: code, codeName: (rec[f.nameKey] as string | undefined) || code }, ...list];
      }
      return next;
    });
  }

  protected optionsOf(f: RecordField): SyCodeOption[] {
    return this.options()[f.key] ?? [];
  }

  protected codeLabel(opt: SyCodeOption): string {
    return opt.codeName || opt.nameVi || opt.codeNo;
  }

  // ================= Nhập liệu =================

  protected label(f: RecordField): string {
    return this.i18n.t(f.label.key, f.label.fallback) + (f.suffix ?? '');
  }

  protected value(f: RecordField): string {
    return (this.form()[f.key] as string | undefined) ?? '';
  }

  protected setValue(f: RecordField, v: string | null): void {
    this.form.update((r) => ({ ...r, [f.key]: v ?? '' }));
    void this.onParentChanged(f.key);
  }

  protected checked(f: RecordField): boolean {
    return this.form()[f.key] === 'Y';
  }

  protected setChecked(f: RecordField, v: boolean): void {
    this.form.update((r) => ({ ...r, [f.key]: v ? 'Y' : 'N' }));
  }

  protected dateOf(f: RecordField): Date | null {
    return this.dates()[f.key] ?? null;
  }

  protected setDate(f: RecordField, v: Date | null): void {
    this.dates.update((d) => ({ ...d, [f.key]: v }));
    // Bỏ chuỗi gốc: chỉ giữ khi người dùng chưa sửa ô ngày (xem save()).
    this.form.update((r) => ({ ...r, [f.key]: '' }));
  }

  protected onEmpKeywordChange(v: string): void {
    this.empKeyword.set(v);
    if (v !== this.form().empId) {
      this.form.update((r) => ({ ...r, personId: '', empId: '', localName: '', deptName: '' }));
    }
  }

  protected onEmpPicked(emp: EmpSearchRow): void {
    this.empKeyword.set(emp.empId);
    this.form.update((r) => ({ ...r, personId: emp.personId, empId: emp.empId, localName: emp.localName, deptName: emp.deptName }));
  }

  protected onFileChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.file.set(input.files?.[0] ?? null);
    input.value = '';
  }

  // ================= Lưu =================

  private isDateField(f: RecordField): boolean {
    return !f.readonly && (f.type === 'date' || f.type === 'month');
  }

  private parse(v: string | undefined, type: string): Date | null {
    if (!v) return null;
    if (type === 'month') {
      const m = /^(\d{1,2})\/(\d{4})$/.exec(v.trim());
      return m ? new Date(Number(m[2]), Number(m[1]) - 1, 1) : null;
    }
    const d = parseDdMmYyyy(v.trim());
    if (d) return d;
    // Dữ liệu cũ ở cột chuỗi (vd. ngày cấp CCCD): YYYY-MM-DD, YYYY.MM.DD, YYYY/MM/DD, DD.MM.YYYY, DD-MM-YYYY.
    const ymd = /^(\d{4})[-./](\d{1,2})[-./](\d{1,2})/.exec(v.trim());
    if (ymd) return new Date(Number(ymd[1]), Number(ymd[2]) - 1, Number(ymd[3]));
    const dmy = /^(\d{1,2})[-./](\d{1,2})[-./](\d{4})$/.exec(v.trim());
    return dmy ? new Date(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1])) : null;
  }

  private format(d: Date | null | undefined, type: string): string {
    if (!d) return '';
    const pattern = type === 'month' ? 'MM/yyyy' : 'dd/MM/yyyy';
    return formatDate(d, pattern, 'en-US');
  }

  async save(): Promise<void> {
    const rec: InfoRecord = { ...this.form(), kind: this.activeKind() };
    for (const f of this.cfg().fields) {
      if (this.isDateField(f)) {
        // Dữ liệu cũ sai định dạng (không đọc được) mà chưa sửa: gửi nguyên chuỗi để backend báo lỗi, không lưu thành rỗng.
        const raw = (rec[f.key] as string | undefined) ?? '';
        (rec as unknown as Record<string, string>)[f.key] = this.format(this.dates()[f.key], f.type) || raw;
      }
    }
    if (!rec.recordNo && !rec.personId) {
      this.message.warning(this.i18n.t('eis.msg.empRequired', 'Vui lòng chọn nhân viên.'));
      return;
    }
    for (const f of this.cfg().fields) {
      if (!f.required) continue;
      const v = f.type === 'file' ? this.file() : String(rec[f.key] ?? '').trim();
      if (!v) {
        this.message.warning(`${this.i18n.t('eis.msg.requiredField', 'Vui lòng nhập')}: ${this.label(f)}`);
        return;
      }
    }
    for (const f of this.cfg().fields.filter((x) => x.type === 'number')) {
      const v = String(rec[f.key] ?? '').trim().replace(/,/g, '');
      if (v && isNaN(Number(v))) {
        this.message.warning(`${this.label(f)}: ${this.i18n.t('eis.msg.mustBeNumber', 'phải là số')}`);
        return;
      }
    }
    // Ngoại ngữ: trang tra cứu chỉ hiện bản ghi có file (như bản cũ) -> thêm mới bắt buộc file.
    if (this.activeKind() === 'language' && !rec.recordNo && !this.file()) {
      this.message.warning(this.i18n.t('eis.msg.fileRequired', 'Vui lòng đính kèm file chứng chỉ.'));
      return;
    }
    this.saving.set(true);
    try {
      const res = await this.service.saveRecord(rec, this.file());
      if (!res.success) {
        this.message.error(this.i18n.t(res.messageKey ?? 'common.saveFailed', res.message || 'Lưu thất bại.'));
        return;
      }
      this.message.success(this.i18n.t('common.saveSuccess', 'Lưu thành công!'));
      this.visible.set(false);
      this.saved.emit(res.recordNo ?? '');
    } catch {
      this.message.error(this.i18n.t('common.saveFailed', 'Lưu thất bại.'));
    } finally {
      this.saving.set(false);
    }
  }
}
