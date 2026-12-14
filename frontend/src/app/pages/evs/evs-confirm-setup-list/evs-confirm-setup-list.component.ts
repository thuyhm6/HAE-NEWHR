import { Component, OnInit, inject, signal } from '@angular/core';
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
import { EvsCommonService, EvsEmployeeOption, EvsResumeOption } from '../shared/evs-common.service';
import { EvsEmployeePickerComponent } from '../shared/evs-employee-picker/evs-employee-picker.component';
import { EvsConfirmSetupListService, EvsConfirmSetupRow } from './evs-confirm-setup-list.service';

type Level = 1 | 2 | 3;
/** null = đã xóa người xác nhận ở cấp đó. */
type PendingRow = Partial<Record<Level, EvsEmployeeOption | null>>;
type PickerTarget = { kind: 'row'; seq: string; level: Level } | { kind: 'bulk' };

/**
 * Thiết lập người xác nhận (EVS_OBJECT_CONFIRM) - port evs/manage/viewEvsConfirmSetupList.jsp dự án cũ
 * (EvsManageCtroller#viewEvsConfirmSetupList / #saveEvsObjectConfirmInfo).
 * - Bấm ô họ tên người xác nhận cấp 1/2/3 để chọn lại (bản cũ: sửa trực tiếp mã NV trong ô).
 * - "Thực hiện tất cả": gán người xác nhận ở giai đoạn đã chọn cho các dòng được tick.
 * - Lưu: chỉ gửi các dòng đã thay đổi (modifyFlag của bản cũ), gọi PR_MODIFY_CONFIRM_INFO cấp 1..3.
 */
@Component({
  selector: 'app-evs-confirm-setup-list',
  standalone: true,
  imports: [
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
  templateUrl: './evs-confirm-setup-list.component.html',
  styleUrl: './evs-confirm-setup-list.component.scss',
})
export class EvsConfirmSetupListComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  /** Bản cũ không phân trang - hiển thị tối đa 1 trang lớn. */
  protected readonly defaultPageSize = TABLE_PAGE_SIZE_OPTIONS[TABLE_PAGE_SIZE_OPTIONS.length - 1];
  protected readonly levels: Level[] = [1, 2, 3];

  private readonly service = inject(EvsConfirmSetupListService);
  private readonly common = inject(EvsCommonService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  private readonly route = inject(ActivatedRoute);
  protected readonly i18n = inject(I18nService);

  private evsType = 'performance';

  protected readonly resumeOptions = signal<EvsResumeOption[]>([]);
  protected readonly resumeSeq = signal<string | null>(null);
  protected readonly deptTree = signal<NzTreeNodeOptions[]>([]);
  protected readonly deptNo = signal<string | null>(null);
  protected readonly sonFlag = signal(false);

  protected readonly rows = signal<EvsConfirmSetupRow[]>([]);
  protected readonly loading = signal(false);
  protected readonly checked = signal<Set<string>>(new Set());
  /** Thay đổi chưa lưu theo SEQ (tương đương modifyFlag_${SEQ} = "modify" của bản cũ). */
  protected readonly pending = signal<Map<string, PendingRow>>(new Map());

  // Khối "Giai đoạn / Người xác nhận / Thực hiện tất cả"
  protected readonly bulkStage = signal<string>('');
  protected readonly bulkKeyword = signal('');
  protected readonly bulkEmp = signal<EvsEmployeeOption | null>(null);

  protected readonly pickerVisible = signal(false);
  protected readonly pickerKeyword = signal('');
  private pickerTarget: PickerTarget | null = null;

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
    await this.search();
  }

  onResumeChange(seq: string | null): void {
    this.resumeSeq.set(seq);
    this.common.rememberResumeSeq(seq);
  }

  async search(): Promise<void> {
    const resumeSeq = this.resumeSeq();
    if (!resumeSeq) return;
    this.loading.set(true);
    try {
      this.rows.set(await this.service.getList(resumeSeq, this.deptNo() ?? '', this.sonFlag() ? '1' : ''));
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

  // ── Hiển thị người xác nhận (đã sửa hoặc gốc) ──
  private current(row: EvsConfirmSetupRow, level: Level): { personId: string; name: string; grade: string } {
    const p = this.pending().get(row.seq ?? '');
    if (p && level in p) {
      const emp = p[level];
      return { personId: emp?.personId ?? '', name: emp?.localName ?? '', grade: emp?.postGradeName ?? '' };
    }
    const r = row as Record<string, string | undefined>;
    return { personId: r[`personId${level}`] ?? '', name: r[`localName${level}`] ?? '', grade: r[`postGradeName${level}`] ?? '' };
  }

  name(row: EvsConfirmSetupRow, level: Level): string {
    return this.current(row, level).name;
  }

  grade(row: EvsConfirmSetupRow, level: Level): string {
    return this.current(row, level).grade;
  }

  isModified(seq?: string): boolean {
    return !!seq && this.pending().has(seq);
  }

  private setPending(seq: string, level: Level, emp: EvsEmployeeOption | null): void {
    const map = new Map(this.pending());
    map.set(seq, { ...(map.get(seq) ?? {}), [level]: emp });
    this.pending.set(map);
  }

  clearCell(row: EvsConfirmSetupRow, level: Level, event: Event): void {
    event.stopPropagation();
    if (row.seq) this.setPending(row.seq, level, null);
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
  openRowPicker(row: EvsConfirmSetupRow, level: Level): void {
    if (!row.seq) return;
    this.pickerTarget = { kind: 'row', seq: row.seq, level };
    this.pickerKeyword.set('');
    this.pickerVisible.set(true);
  }

  /** Bản cũ: nhập mã NV + Enter → đúng 1 người thì điền luôn, ngược lại mở popup tìm kiếm. */
  async lookupBulk(): Promise<void> {
    const kw = this.bulkKeyword().trim();
    if (kw) {
      const found = await this.common.searchEmployee(kw, this.resumeSeq() ?? '').catch(() => []);
      if (found.length === 1) {
        this.setBulkEmp(found[0]);
        return;
      }
    }
    this.pickerTarget = { kind: 'bulk' };
    this.pickerKeyword.set(kw);
    this.pickerVisible.set(true);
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
    const target = this.pickerTarget;
    if (!target) return;
    if (target.kind === 'bulk') this.setBulkEmp(emp);
    else this.setPending(target.seq, target.level, emp);
  }

  /** "Xóa" của khối giai đoạn - xóa người xác nhận đang chọn. */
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
    const emp = this.bulkEmp();
    const map = new Map(this.pending());
    this.rows().forEach((row) => {
      if (row.seq && this.checked().has(row.seq)) {
        map.set(row.seq, { ...(map.get(row.seq) ?? {}), [level]: emp });
      }
    });
    this.pending.set(map);
  }

  save(): void {
    const resumeSeq = this.resumeSeq() ?? '';
    const list = this.rows()
      .filter((row) => this.isModified(row.seq))
      .map((row) => ({
        seq: row.seq!,
        resumeSeq,
        personId1: this.current(row, 1).personId,
        personId2: this.current(row, 2).personId,
        personId3: this.current(row, 3).personId,
      }));
    if (!list.length) {
      this.message.info(this.i18n.t('ess.message.NO_NEED_TO_SAVE_DATA', 'Không có dữ liệu cần lưu'));
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('ess.message.confirm_sava', 'Đồng ý lưu không?'),
      nzOnOk: async () => {
        try {
          const res = await this.service.save(list);
          if (res.success) {
            this.message.success(this.i18n.t(res.messageKey ?? 'alert.message.add_success', 'Thêm thành công!'));
            await this.search();
          } else {
            this.message.error(res.message || this.i18n.t('common.error', 'Lỗi'));
          }
        } catch {
          this.message.error(this.i18n.t('common.error', 'Lỗi'));
        }
      },
    });
  }
}
