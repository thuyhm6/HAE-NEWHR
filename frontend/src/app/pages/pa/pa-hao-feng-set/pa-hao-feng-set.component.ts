import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import * as XLSX from 'xlsx';

import { AuthService } from '../../../auth/auth.service';
import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../../core/config/table-pagination.config';
import { I18nService } from '../../../i18n/i18n.service';
import { AttendanceExForBatchService, SyCodeOption } from '../../ess/attendance-ex-for-batch/attendance-ex-for-batch.service';
import {
  HFS_POST_GRADE_PARENT_CODE,
  HaoFengPayStep,
  HaoFengResponse,
  HaoFengRow,
  HaoFengSaveItem,
  PaHaoFengSetService,
} from './pa-hao-feng-set.service';

/** Giá trị đang sửa của 1 dòng (các ô sysLog="text" bản cũ: tháng bắt đầu/kết thúc, lương cơ bản). */
interface HfsEdit {
  startMonth: Date | null;
  endMonth: Date | null;
  basePay: number | null;
}

/** MMYYYY -> Date (ngày 01) */
function hfsParseMonth(v?: string | null): Date | null {
  if (!v || !/^\d{6}$/.test(v)) return null;
  return new Date(Number(v.substring(2)), Number(v.substring(0, 2)) - 1, 1);
}

/** Date -> MMYYYY */
function hfsMonthValue(d: Date | null): string {
  if (!d) return '';
  return String(d.getMonth() + 1).padStart(2, '0') + d.getFullYear();
}

/** MMYYYY -> MM/YYYY (hiển thị) */
function hfsMonthLabel(v?: string | null): string {
  return v && /^\d{6}$/.test(v) ? `${v.substring(0, 2)}/${v.substring(2)}` : v ?? '';
}

/**
 * Bậc lương (/pa/salaryCanShu/viewHaoFengSetList) - port từ viewHaoFengSetList.jsp dự án cũ:
 * - Tra cứu theo chức vụ / bậc lương (phụ thuộc chức vụ) / tình trạng sử dụng (mặc định "Sử dụng").
 * - Lưới: sửa trực tiếp tháng bắt đầu, tháng kết thúc, lương cơ bản (sửa là tự tick dòng như bản cũ);
 *   "Lưu" ghi các dòng đã tick, "Không sử dụng" chuyển ACTIVITY = 0.
 * - "Thêm mới": modal thay cho dialog addHaoFengGuanLi.jsp. "Xuất Excel": .xlsx theo điều kiện hiện tại.
 */
@Component({
  selector: 'app-pa-hao-feng-set',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NzButtonModule,
    NzDatePickerModule,
    NzIconModule,
    NzInputModule,
    NzInputNumberModule,
    NzModalModule,
    NzSelectModule,
    NzTableModule,
  ],
  templateUrl: './pa-hao-feng-set.component.html',
  styleUrl: './pa-hao-feng-set.component.scss',
})
export class PaHaoFengSetComponent implements OnInit {
  private readonly service = inject(PaHaoFengSetService);
  private readonly codeService = inject(AttendanceExForBatchService);
  private readonly authService = inject(AuthService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  protected readonly i18n = inject(I18nService);

  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;

  // ── Điều kiện tìm kiếm ──
  protected readonly postGradeOptions = signal<SyCodeOption[]>([]);
  protected readonly searchPostGradeNo = signal<string | null>(null);
  protected readonly searchPayStepOptions = signal<HaoFengPayStep[]>([]);
  protected readonly searchPayStep = signal<string | null>(null);
  protected readonly searchActivity = signal<string>('1');

  // ── Lưới ──
  protected readonly rows = signal<HaoFengRow[]>([]);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly exporting = signal(false);
  protected readonly quickFilter = signal('');
  protected readonly checkedSeqs = signal<Set<number>>(new Set());
  protected readonly edits = signal<Map<number, HfsEdit>>(new Map());

  protected readonly displayRows = computed(() => {
    const kw = this.quickFilter().trim().toLowerCase();
    if (!kw) return this.rows();
    return this.rows().filter((r) =>
      [r.cpnyId, r.postGradeName, r.payStepName, r.startMonth, r.endMonth, hfsMonthLabel(r.startMonth), hfsMonthLabel(r.endMonth), r.basePay]
        .some((v) => v !== null && v !== undefined && String(v).toLowerCase().includes(kw)),
    );
  });
  protected readonly allChecked = computed(() => {
    const rows = this.displayRows();
    return rows.length > 0 && rows.every((r) => this.checkedSeqs().has(r.seq));
  });
  protected readonly indeterminate = computed(() => !this.allChecked() && this.displayRows().some((r) => this.checkedSeqs().has(r.seq)));

  // ── Modal thêm mới ──
  protected readonly addVisible = signal(false);
  protected readonly adding = signal(false);
  protected readonly addPostGradeNo = signal<string | null>(null);
  protected readonly addPayStepOptions = signal<HaoFengPayStep[]>([]);
  protected readonly addPayStep = signal<string | null>(null);
  protected readonly addStartMonth = signal<Date | null>(null);
  protected readonly addEndMonth = signal<Date | null>(null);
  protected readonly addBasePay = signal<number | null>(null);
  protected readonly addActivity = signal<string>('1');

  protected readonly cpnyId = computed(() => this.authService.currentUser()?.cpnyId ?? '');

  protected readonly monthLabel = hfsMonthLabel;

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    if (!this.authService.currentUser()) {
      await this.authService.loadCurrentUser();
    }
    try {
      this.postGradeOptions.set(await this.codeService.getCodeList(HFS_POST_GRADE_PARENT_CODE));
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    }
    await this.search();
  }

  codeLabel(opt: SyCodeOption): string {
    return opt.codeName || opt.nameVi || opt.codeNo;
  }

  // ── Tìm kiếm ──────────────────────────────────────────────────────────────

  /** Đổi chức vụ -> nạp lại bậc lương (viewHaoFeng bản cũ) */
  async onSearchPostGradeChange(value: string | null): Promise<void> {
    this.searchPostGradeNo.set(value);
    this.searchPayStep.set(null);
    this.searchPayStepOptions.set(value ? await this.loadPaySteps(value) : []);
  }

  private async loadPaySteps(postGradeNo: string): Promise<HaoFengPayStep[]> {
    try {
      return await this.service.getPayStepList(postGradeNo);
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
      return [];
    }
  }

  async search(): Promise<void> {
    this.loading.set(true);
    try {
      this.rows.set(await this.service.getList(this.currentFilter()));
      this.checkedSeqs.set(new Set());
      this.edits.set(new Map());
    } catch {
      this.rows.set([]);
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.loading.set(false);
    }
  }

  private currentFilter() {
    return { postGradeNo: this.searchPostGradeNo(), payStep: this.searchPayStep(), activity: this.searchActivity() };
  }

  // ── Chọn dòng ─────────────────────────────────────────────────────────────

  isChecked(row: HaoFengRow): boolean {
    return this.checkedSeqs().has(row.seq);
  }

  setChecked(seq: number, checked: boolean): void {
    const set = new Set(this.checkedSeqs());
    if (checked) set.add(seq);
    else set.delete(seq);
    this.checkedSeqs.set(set);
  }

  onAllChecked(checked: boolean): void {
    const set = new Set(this.checkedSeqs());
    for (const r of this.displayRows()) {
      if (checked) set.add(r.seq);
      else set.delete(r.seq);
    }
    this.checkedSeqs.set(set);
  }

  // ── Sửa trực tiếp trên lưới ───────────────────────────────────────────────

  private editOf(row: HaoFengRow): HfsEdit {
    return (
      this.edits().get(row.seq) ?? {
        startMonth: hfsParseMonth(row.startMonth),
        endMonth: hfsParseMonth(row.endMonth),
        basePay: row.basePay ?? null,
      }
    );
  }

  editValue<K extends keyof HfsEdit>(row: HaoFengRow, field: K): HfsEdit[K] {
    return this.editOf(row)[field];
  }

  /** Sửa ô -> tự tick dòng (input checkbox attr checked trong onblur bản cũ) */
  onEdit<K extends keyof HfsEdit>(row: HaoFengRow, field: K, value: HfsEdit[K]): void {
    const map = new Map(this.edits());
    map.set(row.seq, { ...this.editOf(row), [field]: value });
    this.edits.set(map);
    this.setChecked(row.seq, true);
  }

  save(): void {
    const checked = this.rows().filter((r) => this.isChecked(r));
    if (!checked.length) {
      this.message.info(this.i18n.t('ess.message.NO_NEED_TO_SAVE_DATA', 'Không có dữ liệu cần lưu'));
      return;
    }
    const items: HaoFengSaveItem[] = [];
    for (const row of checked) {
      const e = this.editOf(row);
      if (!e.startMonth) {
        this.message.warning(this.i18n.t('alert.message.pa.salary.startMonthIsNotCorrect', 'Tháng bắt đầu không hợp lệ'));
        return;
      }
      const start = hfsMonthValue(e.startMonth);
      const end = hfsMonthValue(e.endMonth);
      if (end && this.yyyyMm(end) < this.yyyyMm(start)) {
        this.message.error(
          this.i18n.t('alert.message.pa.insurance.endMonthIsBeforeStartDate', 'Tháng kết thúc không được sớm hơn tháng bắt đầu, xin nhập lại!'),
        );
        return;
      }
      items.push({ seq: row.seq, startMonth: start, endMonth: end || null, basePay: e.basePay });
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('ess.message.confirm_sava', 'Đồng ý lưu không?'),
      nzOnOk: async () => {
        this.saving.set(true);
        try {
          const res = await this.service.save(items);
          if (this.handleResponse(res, 'alert.message.save_success', 'Lưu thành công!')) await this.search();
        } catch {
          this.message.error(this.i18n.t('alert.message.update_fail', 'Sửa thất bại!'));
        } finally {
          this.saving.set(false);
        }
      },
    });
  }

  /** "Không sử dụng" các dòng đã tick (deleteHaoFengSheZhiInfo bản cũ) */
  disable(): void {
    const seqs = this.rows().filter((r) => this.isChecked(r)).map((r) => r.seq);
    if (!seqs.length) {
      this.message.info(this.i18n.t('pa.viewHaoFengSetList.QINGXUANZECAOZUOXINXI.b', 'Xin chọn thông tin thực hiện!'));
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('pa.viewHaoFengSetList.QUEDINGYAOJINYONGMA.b', 'Đồng ý không sử dụng?'),
      nzOkDanger: true,
      nzOnOk: async () => {
        try {
          const res = await this.service.disable(seqs);
          if (this.handleResponse(res, 'pa.salary.canShu.caozuo_success', 'Thực hiện thành công!')) await this.search();
        } catch {
          this.message.error(this.i18n.t('alert.message.update_fail', 'Sửa thất bại!'));
        }
      },
    });
  }

  private yyyyMm(mmYyyy: string): string {
    return mmYyyy.substring(2) + mmYyyy.substring(0, 2);
  }

  /** true = thành công */
  private handleResponse(res: HaoFengResponse, okKey: string, okFallback: string): boolean {
    if (res.success) {
      this.message.success(this.i18n.t(res.messageKey || okKey, okFallback));
      return true;
    }
    const text = res.messageKey ? this.i18n.t(res.messageKey, res.message || '') : res.message;
    this.message.error(text || this.i18n.t('common.error', 'Lỗi'));
    return false;
  }

  // ── Thêm mới ──────────────────────────────────────────────────────────────

  openAdd(): void {
    this.addPostGradeNo.set(null);
    this.addPayStepOptions.set([]);
    this.addPayStep.set(null);
    this.addStartMonth.set(null);
    this.addEndMonth.set(null);
    this.addBasePay.set(null);
    this.addActivity.set('1');
    this.addVisible.set(true);
  }

  async onAddPostGradeChange(value: string | null): Promise<void> {
    this.addPostGradeNo.set(value);
    this.addPayStep.set(null);
    this.addPayStepOptions.set(value ? await this.loadPaySteps(value) : []);
  }

  async submitAdd(): Promise<void> {
    const postGradeNo = this.addPostGradeNo();
    const payStep = this.addPayStep();
    const start = hfsMonthValue(this.addStartMonth());
    const end = hfsMonthValue(this.addEndMonth());
    if (!postGradeNo || !payStep || !start) {
      this.message.warning(this.i18n.t('hfs.msg.requiredGradeStepMonth', 'Chức vụ, bậc lương và tháng bắt đầu không được để trống.'));
      return;
    }
    if (end && this.yyyyMm(end) < this.yyyyMm(start)) {
      this.message.error(
        this.i18n.t('alert.message.pa.insurance.endMonthIsBeforeStartDate', 'Tháng kết thúc không được sớm hơn tháng bắt đầu, xin nhập lại!'),
      );
      return;
    }
    this.adding.set(true);
    try {
      const res = await this.service.add({
        postGradeNo,
        payStep,
        startMonth: start,
        endMonth: end || null,
        basePay: this.addBasePay(),
        activity: this.addActivity(),
      });
      if (this.handleResponse(res, 'alert.message.add_success', 'Thêm thành công!')) {
        this.addVisible.set(false);
        await this.search();
      }
    } catch {
      this.message.error(this.i18n.t('alert.message.add_fail', 'Lưu thất bại!'));
    } finally {
      this.adding.set(false);
    }
  }

  // ── Xuất Excel (viewHaoFengSetListExcel bản cũ) ───────────────────────────

  async exportExcel(): Promise<void> {
    this.exporting.set(true);
    try {
      const data = await this.service.getList(this.currentFilter());
      const header = [
        this.i18n.t('pa.salary.canShu.xianSHiShunXu', 'NO.'),
        this.i18n.t('pa.salary.canShu.faRen', 'Pháp nhân'),
        this.i18n.t('ess.trans.title.postGradeName', 'Chức vụ'),
        this.i18n.t('hrm.recruitManage.NIANZI_DENGJI.Z', 'Bậc lương'),
        this.i18n.t('pa.insurance.title.startMonth', 'Tháng bắt đầu'),
        this.i18n.t('pa.insurance.title.endMonth', 'Tháng kết thúc'),
        this.i18n.t('pa.salary.canShu.jibengongzi', 'Lương cơ bản'),
        this.i18n.t('sys.arAffirmPost.title.ableStatus', 'Tình trạng sử dụng'),
      ];
      const body = data.map((r, i) => [
        i + 1,
        r.cpnyId ?? '',
        r.postGradeName ?? '',
        r.payStepName ?? '',
        r.startMonth ?? '',
        r.endMonth ?? '',
        r.basePay ?? '',
        this.activityLabel(r.activity),
      ]);
      const ws = XLSX.utils.aoa_to_sheet([header, ...body]);
      ws['!cols'] = [{ wch: 6 }, { wch: 12 }, { wch: 24 }, { wch: 14 }, { wch: 14 }, { wch: 14 }, { wch: 16 }, { wch: 20 }];
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'HaoFeng');
      XLSX.writeFile(wb, 'paGradeHaoFeng.xlsx');
    } catch {
      this.message.error(this.i18n.t('common.error', 'Lỗi'));
    } finally {
      this.exporting.set(false);
    }
  }

  activityLabel(activity?: string): string {
    if (activity === '1') return this.i18n.t('sys.arAffirmPost.title.able', 'Sử dụng');
    if (activity === '0') return this.i18n.t('pa.viewHaoFengSetList.JINYONG.b', 'Không sử dụng');
    return '';
  }

  formatMoney(v: number | null | undefined): string {
    return v === null || v === undefined ? '' : Math.round(Number(v)).toLocaleString('en-US');
  }

  /** Định dạng #,##0 cho ô nhập lương cơ bản (fmt:formatNumber bản cũ) */
  protected readonly moneyFormatter = (v: number | string | null): string =>
    v === null || v === '' || v === undefined ? '' : String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  protected readonly moneyParser = (v: string): number => Number(String(v).replace(/,/g, '')) || 0;
}
