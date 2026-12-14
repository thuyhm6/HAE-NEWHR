import { NgTemplateOutlet } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzTreeNodeOptions } from 'ng-zorro-antd/core/tree';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTreeSelectModule } from 'ng-zorro-antd/tree-select';

import { TABLE_PAGE_SIZE_OPTIONS } from '../../../core/config/table-pagination.config';
import { I18nService } from '../../../i18n/i18n.service';
import { buildSqlMasterExportUrl } from '../../../shared/ess-list-utils';
import { EvsCodeOption, EvsCommonService, EvsEmployeeOption, EvsResumeOption } from '../shared/evs-common.service';
import { EvsEmployeePickerComponent } from '../shared/evs-employee-picker/evs-employee-picker.component';
import { EvsAffirmorRow, EvsAffirmorSetupService, EvsActionResponse } from './evs-affirmor-setup.service';

type Level = 1 | 2;
type EditField = 'listTypeName' | 'evsGroupName' | 'evsOccGroupName';
interface PendingRow {
  1?: EvsEmployeeOption | null;
  2?: EvsEmployeeOption | null;
  listTypeName?: string;
  evsGroupName?: string;
  evsOccGroupName?: string;
}
type PickerTarget =
  | { kind: 'row'; seq: string; level: Level }
  | { kind: 'bulk' }
  | { kind: 'add'; field: 'object' | 'affirm1' | 'affirm2' };

const TEMPLATE_DOWNLOAD_URL = '/sy/excel/api/downloadTemplate?templateName=EvsObject_add_Template';
/** Đợt đánh giá đã kết thúc: JSP cũ ẩn Tạo mục tiêu / Lưu / Bắt đầu đánh giá / Email. */
const RESUME_FINISHED = '4';

/**
 * Thiết lập đối tượng đánh giá & người đánh giá - port evs/manage/viewEvsAffirmorSetup.jsp dự án cũ
 * (EvsManageCtroller#viewEvsAffirmorSetupList, createEvsTarget, evsStart, SendEvsEmailTask,
 * saveEvsObjectInfo, deleteEvsObjectInfo, viewAddEvsObject).
 * - Ô Loại bảng ĐG / Nhóm ĐG / Nhóm nghề (chỉ evsType=ability) chọn trực tiếp từ mã EVS_PARAM của đợt.
 * - Bấm ô người đánh giá lần 1/2 để chọn lại; "Thực hiện tất cả" gán cho các dòng được tick.
 * - Lưu chỉ gửi các dòng đã thay đổi (modifyFlag của bản cũ).
 * Bổ sung so với bản cũ (giữ từ bản Angular trước): Tải file mẫu / Import Excel.
 */
@Component({
  selector: 'app-evs-affirmor-setup',
  standalone: true,
  imports: [
    NgTemplateOutlet,
    FormsModule,
    NzButtonModule,
    NzCheckboxModule,
    NzIconModule,
    NzInputModule,
    NzModalModule,
    NzSelectModule,
    NzTableModule,
    NzTreeSelectModule,
    EvsEmployeePickerComponent,
  ],
  templateUrl: './evs-affirmor-setup.component.html',
  styleUrl: './evs-affirmor-setup.component.scss',
})
export class EvsAffirmorSetupComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  /** Bản cũ: iDisplayLength = 50. */
  protected readonly defaultPageSize = 50;
  protected readonly levels: Level[] = [1, 2];

  private readonly service = inject(EvsAffirmorSetupService);
  private readonly common = inject(EvsCommonService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  private readonly route = inject(ActivatedRoute);
  protected readonly i18n = inject(I18nService);

  protected evsType = 'performance';

  protected readonly resumeOptions = signal<EvsResumeOption[]>([]);
  protected readonly resumeSeq = signal<string | null>(null);
  protected readonly deptTree = signal<NzTreeNodeOptions[]>([]);
  protected readonly deptNo = signal<string | null>(null);
  protected readonly sonFlag = signal(false);
  /** Đợt đánh giá chưa kết thúc (ACTIVITY != 4). */
  protected readonly editable = computed(
    () => this.resumeOptions().find((r) => r.seq === this.resumeSeq())?.activity !== RESUME_FINISHED,
  );

  protected readonly listTypeOptions = signal<EvsCodeOption[]>([]);
  protected readonly groupOptions = signal<EvsCodeOption[]>([]);
  protected readonly occGroupOptions = signal<EvsCodeOption[]>([]);

  protected readonly rows = signal<EvsAffirmorRow[]>([]);
  protected readonly loading = signal(false);
  protected readonly checked = signal<Set<string>>(new Set());
  protected readonly pending = signal<Map<string, PendingRow>>(new Map());
  /** Ô đang sửa dạng select: `${seq}|${field}`. */
  protected readonly editingCell = signal<string | null>(null);

  protected readonly bulkStage = signal('');
  protected readonly bulkKeyword = signal('');
  protected readonly bulkEmp = signal<EvsEmployeeOption | null>(null);

  protected readonly pickerVisible = signal(false);
  protected readonly pickerKeyword = signal('');
  private pickerTarget: PickerTarget | null = null;

  // Popup thêm đối tượng (viewAddEvsObject)
  protected readonly addVisible = signal(false);
  protected readonly addSaving = signal(false);
  protected readonly addObject = signal<EvsEmployeeOption | null>(null);
  protected readonly addAffirm1 = signal<EvsEmployeeOption | null>(null);
  protected readonly addAffirm2 = signal<EvsEmployeeOption | null>(null);

  // Import Excel
  protected readonly importVisible = signal(false);
  protected readonly importFile = signal<File | null>(null);
  protected readonly importing = signal(false);

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    this.evsType = this.route.snapshot.queryParamMap.get('evsType') || 'performance';
    const [tree, resumes] = await Promise.all([
      this.common.getDeptTree().catch(() => []),
      this.common.getResumeOptions(this.evsType).catch(() => []),
    ]);
    this.deptTree.set(tree);
    this.resumeOptions.set(resumes);
    this.resumeSeq.set(this.common.pickResumeSeq(resumes));
    await this.search('1');
  }

  onResumeChange(seq: string | null): void {
    this.resumeSeq.set(seq);
    this.common.rememberResumeSeq(seq);
  }

  /** searchType 1 = Tra cứu, 0 = Tra cứu đối tượng chưa đăng ký. */
  async search(searchType: '0' | '1' = '1'): Promise<void> {
    const resumeSeq = this.resumeSeq();
    if (!resumeSeq) return;
    this.loading.set(true);
    try {
      const [list, listTypes, groups, occGroups] = await Promise.all([
        this.service.getList({
          resumeSeq,
          evsType: this.evsType,
          searchDeptNo: this.deptNo() ?? '',
          sonFlag: this.sonFlag() ? '1' : '',
          searchType,
        }),
        this.common.getParamCodes(resumeSeq, 'LIST').catch(() => []),
        this.common.getParamCodes(resumeSeq, 'GROUP').catch(() => []),
        this.common.getParamCodes(resumeSeq, 'FAMILY').catch(() => []),
      ]);
      this.rows.set(list);
      this.listTypeOptions.set(listTypes);
      this.groupOptions.set(groups);
      this.occGroupOptions.set(occGroups);
      this.pending.set(new Map());
      this.checked.set(new Set());
    } catch {
      this.rows.set([]);
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.loading.set(false);
    }
  }

  exportUrl(): string {
    return buildSqlMasterExportUrl('178', {
      RESUME_SEQ: this.resumeSeq() ?? '',
      evsType: this.evsType,
      searchType: '1',
      DEPTNO: this.deptNo() ?? '',
      SON_FLAG: this.sonFlag() ? '1' : '',
    });
  }

  // ── Giá trị hiển thị (đã sửa hoặc gốc) ──
  private affirm(row: EvsAffirmorRow, level: Level): { personId: string; name: string; grade: string } {
    const p = this.pending().get(row.seq ?? '');
    if (p && level in p) {
      const emp = p[level];
      return { personId: emp?.personId ?? '', name: emp?.localName ?? '', grade: emp?.postGradeName ?? '' };
    }
    return level === 1
      ? { personId: row.personId1 ?? '', name: row.localName1 ?? '', grade: row.postGradeName1 ?? '' }
      : { personId: row.personId2 ?? '', name: row.localName2 ?? '', grade: row.postGradeName2 ?? '' };
  }

  name(row: EvsAffirmorRow, level: Level): string {
    return this.affirm(row, level).name;
  }

  grade(row: EvsAffirmorRow, level: Level): string {
    return this.affirm(row, level).grade;
  }

  fieldValue(row: EvsAffirmorRow, field: EditField): string {
    const p = this.pending().get(row.seq ?? '');
    return (p && p[field] !== undefined ? p[field] : row[field]) ?? '';
  }

  isModified(seq?: string): boolean {
    return !!seq && this.pending().has(seq);
  }

  private patch(seq: string, change: PendingRow): void {
    const map = new Map(this.pending());
    map.set(seq, { ...(map.get(seq) ?? {}), ...change });
    this.pending.set(map);
  }

  // ── Ô chọn Loại bảng / Nhóm ĐG / Nhóm nghề (editable type 'select' bản cũ) ──
  isEditing(row: EvsAffirmorRow, field: EditField): boolean {
    return this.editingCell() === `${row.seq}|${field}`;
  }

  startEdit(row: EvsAffirmorRow, field: EditField): void {
    if (row.seq) this.editingCell.set(`${row.seq}|${field}`);
  }

  setField(row: EvsAffirmorRow, field: EditField, value: string | null): void {
    if (row.seq) this.patch(row.seq, { [field]: value ?? '' });
    this.editingCell.set(null);
  }

  optionsFor(field: EditField): EvsCodeOption[] {
    if (field === 'listTypeName') return this.listTypeOptions();
    if (field === 'evsGroupName') return this.groupOptions();
    return this.occGroupOptions();
  }

  clearAffirm(row: EvsAffirmorRow, level: Level, event: Event): void {
    event.stopPropagation();
    if (row.seq) this.patch(row.seq, { [level]: null });
  }

  // ── Checkbox ──
  isChecked(seq?: string): boolean {
    return !!seq && this.checked().has(seq);
  }

  toggleRow(seq: string | undefined, value: boolean): void {
    if (!seq) return;
    const set = new Set(this.checked());
    if (value) set.add(seq);
    else set.delete(seq);
    this.checked.set(set);
  }

  allChecked(): boolean {
    return this.rows().length > 0 && this.rows().every((r) => this.isChecked(r.seq));
  }

  toggleAll(value: boolean): void {
    this.checked.set(value ? new Set(this.rows().map((r) => r.seq!).filter(Boolean)) : new Set());
  }

  // ── Popup chọn nhân viên ──
  openPicker(target: PickerTarget, keyword = ''): void {
    this.pickerTarget = target;
    this.pickerKeyword.set(keyword);
    this.pickerVisible.set(true);
  }

  /** submitKeyClick_affirmorEvs: nhập mã NV + Enter, đúng 1 người thì điền luôn, ngược lại mở popup. */
  async lookupBulk(): Promise<void> {
    const kw = this.bulkKeyword().trim();
    if (kw) {
      const found = await this.common.searchEmployee(kw, this.resumeSeq() ?? '').catch(() => []);
      if (found.length === 1) {
        this.setBulkEmp(found[0]);
        return;
      }
    }
    this.openPicker({ kind: 'bulk' }, kw);
  }

  private setBulkEmp(emp: EvsEmployeeOption): void {
    this.bulkEmp.set(emp);
    this.bulkKeyword.set(`[${emp.empid}]-${emp.localName}`);
  }

  bulkInfo(): string {
    const e = this.bulkEmp();
    return e ? `${e.localName ?? ''}/${e.postGradeName ?? ''}/${e.deptname ?? ''}` : '';
  }

  onPicked(emp: EvsEmployeeOption): void {
    const t = this.pickerTarget;
    if (!t) return;
    if (t.kind === 'bulk') this.setBulkEmp(emp);
    else if (t.kind === 'row') this.patch(t.seq, { [t.level]: emp });
    else if (t.field === 'object') this.addObject.set(emp);
    else if (t.field === 'affirm1') this.addAffirm1.set(emp);
    else this.addAffirm2.set(emp);
  }

  clearBulk(): void {
    this.bulkKeyword.set('');
    this.bulkEmp.set(null);
  }

  /** "Thực hiện tất cả" (viewEvsAffirmorSetup_feedback). */
  applyAll(): void {
    const stage = this.bulkStage();
    if (!stage) {
      this.message.info(this.i18n.t('evs.viewEvsAffirmorSetup.QINGXUANZEPINGJIAJIEDUAN.a', 'Xin chọn giai đoạn đánh giá'));
      return;
    }
    const level = Number(stage) as Level;
    const map = new Map(this.pending());
    this.rows().forEach((row) => {
      if (row.seq && this.checked().has(row.seq)) map.set(row.seq, { ...(map.get(row.seq) ?? {}), [level]: this.bulkEmp() });
    });
    this.pending.set(map);
  }

  // ── Hành động ──
  private handleResult(res: EvsActionResponse, successKey: string, successFallback: string): boolean {
    if (res.success) {
      this.message.success(this.i18n.t(res.messageKey ?? successKey, successFallback));
      return true;
    }
    this.message.error(res.message || this.i18n.t('common.error', 'Lỗi'));
    return false;
  }

  private confirmThen(titleKey: string, titleFallback: string, action: () => Promise<void>): void {
    this.modal.confirm({ nzTitle: this.i18n.t(titleKey, titleFallback), nzOnOk: action });
  }

  createTarget(): void {
    const seq = this.resumeSeq();
    if (!seq) return;
    this.confirmThen(
      'evs.viewEvsAffirmorSetup.QUEDINGYAOSHENGCHENGKAOHEDUIXIANGYIKAOHEZHE.a',
      'Bạn có chắc muốn tạo đối tượng và người đánh giá không?',
      async () => {
        const res = await this.service.createTarget(seq).catch(() => ({ success: false }) as EvsActionResponse);
        if (this.handleResult(res, 'evs.viewProbationResumeList.SHENGCHENGGONGGONG.a', 'Tạo thành công')) await this.search();
      },
    );
  }

  evsStart(): void {
    const seq = this.resumeSeq();
    if (!seq) return;
    this.confirmThen('evs.viewEvsAffirmorSetup.QUEDINGYAOKAISHIKAOHEMA.a', 'Bạn có chắc muốn bắt đầu đánh giá không?', async () => {
      const res = await this.service.evsStart(seq).catch(() => ({ success: false }) as EvsActionResponse);
      if (this.handleResult(res, 'pa.salary.canShu.caozuo_success', 'Thao tác thành công!')) await this.search();
    });
  }

  sendEmail(): void {
    const seq = this.resumeSeq();
    if (!seq) return;
    this.confirmThen('hrm.empinfo.send_email', 'Gửi email?', async () => {
      const res = await this.service.sendEmail(seq).catch(() => ({ success: false }) as EvsActionResponse);
      this.handleResult(res, 'pa.salary.canShu.caozuo_success', 'Thao tác thành công!');
    });
  }

  deleteSelected(): void {
    const seqs = Array.from(this.checked());
    if (!seqs.length) {
      this.message.info(this.i18n.t('evs.viewEvsAffirmorSetup.MEIYOUXUYAOSHANCHUDESHUJU.a', 'Không có dữ liệu cần xóa'));
      return;
    }
    this.confirmThen('js.upload.msg.confirmToDelete', 'Bạn có chắc muốn xóa không?', async () => {
      const res = await this.service.deleteObjects(seqs).catch(() => ({ success: false }) as EvsActionResponse);
      if (this.handleResult(res, 'alert.message.delete_success', 'Xóa thành công!')) await this.search();
    });
  }

  save(): void {
    const resumeSeq = this.resumeSeq() ?? '';
    const list = this.rows()
      .filter((row) => this.isModified(row.seq))
      .map((row) => ({
        seq: row.seq!,
        resumeSeq,
        personId1: this.affirm(row, 1).personId,
        personId2: this.affirm(row, 2).personId,
        listTypeName: this.fieldValue(row, 'listTypeName'),
        evsGroupName: this.fieldValue(row, 'evsGroupName'),
        evsOccGroupName: this.fieldValue(row, 'evsOccGroupName'),
      }));
    if (!list.length) {
      this.message.info(this.i18n.t('ess.message.NO_NEED_TO_SAVE_DATA', 'Không có dữ liệu cần lưu'));
      return;
    }
    this.confirmThen('ess.message.confirm_sava', 'Đồng ý lưu không?', async () => {
      const res = await this.service.saveAll(list).catch(() => ({ success: false }) as EvsActionResponse);
      if (this.handleResult(res, 'alert.message.add_success', 'Lưu thành công!')) await this.search();
    });
  }

  // ── Popup thêm đối tượng ──
  openAdd(): void {
    this.addObject.set(null);
    this.addAffirm1.set(null);
    this.addAffirm2.set(null);
    this.addVisible.set(true);
  }

  empLabel(emp: EvsEmployeeOption | null): string {
    return emp ? `[${emp.empid}]-${emp.localName}` : '';
  }

  saveAdd(): void {
    const resumeSeq = this.resumeSeq();
    const obj = this.addObject();
    if (!resumeSeq) return;
    if (!obj?.personId) {
      this.message.warning(this.i18n.t('evs.viewAddEvsObject.QINGXUANZEYIGEKAOHEZHE.a', 'Vui lòng chọn một đối tượng đánh giá'));
      return;
    }
    this.confirmThen('ess.message.confirm_sava', 'Đồng ý lưu không?', async () => {
      this.addSaving.set(true);
      try {
        const res = await this.service.addObject({
          resumeSeq,
          personId: obj.personId!,
          personId1: this.addAffirm1()?.personId ?? null,
          personId2: this.addAffirm2()?.personId ?? null,
        });
        if (this.handleResult(res, 'liang.alert.message.org.add_success', 'Thêm thành công!')) {
          this.addVisible.set(false);
          await this.search();
        }
      } catch {
        this.message.error(this.i18n.t('common.error', 'Lỗi'));
      } finally {
        this.addSaving.set(false);
      }
    });
  }

  // ── Tải file mẫu / Import Excel ──
  downloadTemplate(): void {
    window.location.href = TEMPLATE_DOWNLOAD_URL;
  }

  openImport(): void {
    this.importFile.set(null);
    this.importVisible.set(true);
  }

  onImportFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.importFile.set(input.files?.length ? input.files[0] : null);
  }

  async submitImport(): Promise<void> {
    const file = this.importFile();
    const resumeSeq = this.resumeSeq();
    if (!file || !resumeSeq) return;
    this.importing.set(true);
    try {
      const res = await this.service.importExcel(file, resumeSeq);
      this.importVisible.set(false);
      if (res.success) this.message.success(this.i18n.t('common.importSuccess', 'Import thành công!'));
      else this.message.warning([res.message, ...(res.errors ?? [])].filter(Boolean).join('\n'));
      await this.search();
    } catch {
      this.message.error(this.i18n.t('common.error', 'Lỗi'));
    } finally {
      this.importing.set(false);
    }
  }
}
