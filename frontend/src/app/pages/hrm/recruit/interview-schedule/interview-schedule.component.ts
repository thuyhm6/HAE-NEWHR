import { CommonModule, formatDate } from '@angular/common';
import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';

import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../../../core/config/table-pagination.config';
import { I18nService } from '../../../../i18n/i18n.service';
import { AttendanceExForBatchService, SyCodeOption } from '../../../ess/attendance-ex-for-batch/attendance-ex-for-batch.service';
import { REC_CODE, RecEmployeeRow, RecInterviewer, RecruitService, errorBody, quickFilterRows } from '../recruit.service';
import { RecResumeDetailModalComponent } from '../shared/rec-resume-detail-modal.component';

/** Số người phỏng vấn tối đa (5 dòng AFFIRMOR_ID1..5 bản cũ). */
const INTERVIEWER_SLOTS = 5;
/** "Thực hiện tất cả": mỗi ứng viên cách nhau 20 phút (viewInterviewSchdule_feedback bản cũ). */
const INTERVAL_MINUTES = 20;
const TIME_FORMAT = 'dd/MM/yyyy HH:mm';

/**
 * Sắp xếp lịch phỏng vấn - port /hrm/recruit/interviewSchedule (interviewSchedule.jsp, InterviewScheduleCtroller)
 * dự án cũ, nhánh HAE.
 * - Danh sách ứng viên REC_TYPE = 1 (đã chọn "Sắp xếp phỏng vấn"), nhập thời gian / địa điểm từng người
 *   hoặc "Thực hiện tất cả" cho các dòng đã chọn (mỗi người +20 phút).
 * - Chọn tối đa 5 người phỏng vấn (theo thứ tự cấp duyệt) rồi "Lưu": tạo REC_INTERVIEW + REC_AFFIRM, REC_TYPE = 3.
 */
@Component({
  selector: 'app-interview-schedule',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NzButtonModule,
    NzCardModule,
    NzDatePickerModule,
    NzFormModule,
    NzGridModule,
    NzIconModule,
    NzInputModule,
    NzModalModule,
    NzSelectModule,
    NzTableModule,
    RecResumeDetailModalComponent,
  ],
  templateUrl: './interview-schedule.component.html',
  styleUrl: './interview-schedule.component.scss',
})
export class InterviewScheduleComponent implements OnInit, OnDestroy {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;
  protected readonly slotIndexes = Array.from({ length: INTERVIEWER_SLOTS }, (_, i) => i);

  private readonly service = inject(RecruitService);
  private readonly codeService = inject(AttendanceExForBatchService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  protected readonly i18n = inject(I18nService);

  protected readonly eduOptions = signal<SyCodeOption[]>([]);
  protected readonly searchKey = signal('');
  protected readonly searchEdu = signal<string | null>(null);

  protected readonly rows = signal<RecEmployeeRow[]>([]);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly quickFilter = signal('');
  protected readonly pageIndex = signal(1);
  protected readonly pageSize = signal(TABLE_DEFAULT_PAGE_SIZE);
  protected readonly checked = signal<Set<string>>(new Set());
  protected readonly viewRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));
  protected readonly allChecked = computed(
    () => this.viewRows().length > 0 && this.viewRows().every((r) => this.checked().has(r.recEmployeeNo)),
  );
  protected readonly someChecked = computed(
    () => !this.allChecked() && this.viewRows().some((r) => this.checked().has(r.recEmployeeNo)),
  );

  /** Thời gian / địa điểm phỏng vấn từng ứng viên (ô nhập trên lưới). */
  protected times: Record<string, Date | null> = {};
  protected addresses: Record<string, string> = {};

  /** Ô nhập chung "Thời gian / Địa điểm" + nút Xóa / Thực hiện tất cả. */
  protected bulkTime: Date | null = null;
  protected bulkAddress = '';

  /** Người phỏng vấn theo thứ tự (null = trống). */
  protected readonly interviewers = signal<(RecInterviewer | null)[]>(Array(INTERVIEWER_SLOTS).fill(null));
  protected readonly slotOptions = signal<RecInterviewer[][]>(Array.from({ length: INTERVIEWER_SLOTS }, () => []));
  protected readonly slotSearching = signal<boolean[]>(Array(INTERVIEWER_SLOTS).fill(false));
  private readonly searchTimers: (ReturnType<typeof setTimeout> | undefined)[] = [];

  protected readonly detailNo = signal<string | null>(null);
  protected readonly detailName = signal<string | undefined>(undefined);

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    this.codeService
      .getCodeList(REC_CODE.finalEdu)
      .then((list) => this.eduOptions.set(list ?? []))
      .catch(() => this.eduOptions.set([]));
    await this.search();
  }

  ngOnDestroy(): void {
    this.searchTimers.forEach((t) => t && clearTimeout(t));
  }

  protected optionLabel(opt: SyCodeOption): string {
    return opt.codeName || opt.nameVi || opt.codeNo;
  }

  protected async search(): Promise<void> {
    this.loading.set(true);
    try {
      const list = await this.service.getInterviewScheduleList({
        key: this.searchKey(),
        finalEduCode: this.searchEdu() ?? undefined,
      });
      this.rows.set(list ?? []);
      this.times = {};
      this.addresses = {};
      (list ?? []).forEach((r) => {
        this.times[r.recEmployeeNo] = parseDateTime(r.interviewTime);
        this.addresses[r.recEmployeeNo] = r.interviewAddress ?? '';
      });
      this.checked.set(new Set());
      this.pageIndex.set(1);
    } catch {
      this.rows.set([]);
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.loading.set(false);
    }
  }

  protected toggleAll(value: boolean): void {
    const next = new Set(this.checked());
    this.viewRows().forEach((r) => (value ? next.add(r.recEmployeeNo) : next.delete(r.recEmployeeNo)));
    this.checked.set(next);
  }

  protected toggleRow(no: string, value: boolean): void {
    const next = new Set(this.checked());
    if (value) next.add(no);
    else next.delete(no);
    this.checked.set(next);
  }

  protected openDetail(row: RecEmployeeRow): void {
    this.detailName.set(row.empName);
    this.detailNo.set(row.recEmployeeNo);
  }

  // ───────────── Thời gian / địa điểm chung ─────────────

  protected clearBulk(): void {
    this.bulkTime = null;
    this.bulkAddress = '';
  }

  /** Gán thời gian (mỗi người +20 phút) và địa điểm cho các dòng đã chọn theo thứ tự trên lưới. */
  protected applyBulk(): void {
    const selected = this.rows().filter((r) => this.checked().has(r.recEmployeeNo));
    if (!selected.length) {
      this.message.error(
        this.i18n.t('alert.message.pa.insurance.pleaseInputDataFirst', 'Xin chọn dữ liệu trước khi lưu!'),
      );
      return;
    }
    let t = this.bulkTime ? new Date(this.bulkTime.getTime()) : null;
    if (t) t.setSeconds(0, 0);
    selected.forEach((r) => {
      this.times[r.recEmployeeNo] = t ? new Date(t.getTime()) : null;
      this.addresses[r.recEmployeeNo] = this.bulkAddress;
      if (t) t = new Date(t.getTime() + INTERVAL_MINUTES * 60 * 1000);
    });
  }

  // ───────────── Người phỏng vấn ─────────────

  protected onInterviewerSearch(slot: number, keyword: string): void {
    const kw = (keyword ?? '').trim();
    if (this.searchTimers[slot]) clearTimeout(this.searchTimers[slot]);
    if (!kw) return;
    this.searchTimers[slot] = setTimeout(async () => {
      this.updateSlot(this.slotSearching, slot, true);
      try {
        const list = await this.service.searchInterviewer(kw);
        this.updateSlot(this.slotOptions, slot, list ?? []);
      } catch {
        this.updateSlot(this.slotOptions, slot, []);
      } finally {
        this.updateSlot(this.slotSearching, slot, false);
      }
    }, 300);
  }

  protected onInterviewerChange(slot: number, personId: string | null): void {
    const current = this.interviewers()[slot];
    const found =
      personId == null
        ? null
        : (this.slotOptions()[slot].find((o) => o.personId === personId) ??
          (current?.personId === personId ? current : null));
    this.updateSlot(this.interviewers, slot, found);
  }

  /** Option hiển thị trong ô chọn: kết quả tìm + người đang chọn (để giữ nhãn). */
  protected slotOptionList(slot: number): RecInterviewer[] {
    const opts = this.slotOptions()[slot];
    const sel = this.interviewers()[slot];
    return sel && !opts.some((o) => o.personId === sel.personId) ? [sel, ...opts] : opts;
  }

  protected interviewerLabel(o: RecInterviewer): string {
    return `${o.empid ?? ''} - ${o.localName ?? ''}`;
  }

  private updateSlot<T>(sig: { (): T[]; set(v: T[]): void }, slot: number, value: T): void {
    const next = [...sig()];
    next[slot] = value;
    sig.set(next);
  }

  // ───────────── Lưu ─────────────

  protected confirmSave(): void {
    const selected = this.rows().filter((r) => this.checked().has(r.recEmployeeNo));
    if (!selected.length) {
      this.message.error(
        this.i18n.t('alert.message.pa.insurance.pleaseInputDataFirst', 'Xin chọn dữ liệu trước khi lưu!'),
      );
      return;
    }
    const interviewerIds = this.interviewers()
      .filter((i): i is RecInterviewer => !!i)
      .map((i) => i.personId);
    if (!interviewerIds.length) {
      this.message.error(this.i18n.t('recruit.msg.selectInterviewer', 'Vui lòng chọn người phỏng vấn.'));
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('zxc.hr.viewEvaluate.title.SAVE_CONFIRM', 'Đồng ý lưu không?'),
      nzOnOk: async () => {
        this.saving.set(true);
        try {
          const res = await this.service.saveInterviewSchedule({
            candidates: selected.map((r) => {
              const t = this.times[r.recEmployeeNo];
              return {
                recEmployeeNo: r.recEmployeeNo,
                interviewTime: t ? formatDate(t, TIME_FORMAT, 'en-US') : null,
                interviewAddress: (this.addresses[r.recEmployeeNo] ?? '').trim() || null,
              };
            }),
            interviewerPersonIds: interviewerIds,
          });
          if (res.success) {
            this.message.success(this.i18n.t(res.messageKey ?? 'ar.alert.message.addempshift.success', 'Lưu thành công!'));
            await this.search();
          } else {
            this.message.error(res.message || this.i18n.t(res.messageKey ?? 'alert.message.add_fail', 'Lưu thất bại!'));
          }
        } catch (err) {
          const body = errorBody(err);
          this.message.error(
            body?.message || this.i18n.t(body?.messageKey ?? 'alert.message.add_fail', 'Lưu thất bại!'),
          );
        } finally {
          this.saving.set(false);
        }
      },
    });
  }
}

function parseDateTime(s?: string | null): Date | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})(?:\s+(\d{2}):(\d{2}))?$/.exec((s ?? '').trim());
  return m ? new Date(+m[3], +m[2] - 1, +m[1], +(m[4] ?? 0), +(m[5] ?? 0)) : null;
}
