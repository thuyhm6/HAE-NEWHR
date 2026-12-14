import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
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
import { REC_CODE, RecEmployeeRow, RecruitService, errorBody, quickFilterRows } from '../recruit.service';
import { RecAffirmModalComponent } from '../shared/rec-affirm-modal.component';
import { RecResumeDetailModalComponent } from '../shared/rec-resume-detail-modal.component';

/**
 * Tiến hành phỏng vấn - port /hrm/recruit/interviewProcess (interviewProcess.jsp, InterviewProcessCtroller)
 * dự án cũ, nhánh HAE.
 * - Người đăng nhập thấy các phiếu phỏng vấn mình là người phỏng vấn (REC_AFFIRM.AFFIRMOR_ID).
 * - Phiếu đang chờ (AFFIRM_FLAG = 0) được nhập Điểm / Ý kiến rồi Duyệt (1) hoặc Từ chối (2).
 */
@Component({
  selector: 'app-interview-process',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NzButtonModule,
    NzCardModule,
    NzFormModule,
    NzGridModule,
    NzIconModule,
    NzInputModule,
    NzModalModule,
    NzSelectModule,
    NzTableModule,
    RecAffirmModalComponent,
    RecResumeDetailModalComponent,
  ],
  templateUrl: './interview-process.component.html',
  styleUrl: './interview-process.component.scss',
})
export class InterviewProcessComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;

  private readonly service = inject(RecruitService);
  private readonly codeService = inject(AttendanceExForBatchService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  protected readonly i18n = inject(I18nService);

  protected readonly eduOptions = signal<SyCodeOption[]>([]);
  protected readonly searchKey = signal('');
  protected readonly searchEdu = signal<string | null>(null);
  /** Tình hình phỏng vấn: 0 đang tiến hành (mặc định) / 1 thông qua / 2 phủ quyết. */
  protected readonly searchStatus = signal<string>('0');

  protected readonly rows = signal<RecEmployeeRow[]>([]);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly quickFilter = signal('');
  protected readonly pageIndex = signal(1);
  protected readonly pageSize = signal(TABLE_DEFAULT_PAGE_SIZE);
  protected readonly checked = signal<Set<string>>(new Set());
  protected readonly viewRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));
  private readonly pendingView = computed(() => this.viewRows().filter((r) => this.isPending(r)));
  protected readonly allChecked = computed(
    () => this.pendingView().length > 0 && this.pendingView().every((r) => this.checked().has(this.rowKey(r))),
  );
  protected readonly someChecked = computed(
    () => !this.allChecked() && this.pendingView().some((r) => this.checked().has(this.rowKey(r))),
  );

  /** Điểm / ý kiến nhập trên lưới (theo khóa phiếu duyệt). */
  protected scores: Record<string, string> = {};
  protected remarks: Record<string, string> = {};

  protected readonly detailNo = signal<string | null>(null);
  protected readonly detailName = signal<string | undefined>(undefined);
  protected readonly affirmNo = signal<string | null>(null);

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    this.codeService
      .getCodeList(REC_CODE.finalEdu)
      .then((list) => this.eduOptions.set(list ?? []))
      .catch(() => this.eduOptions.set([]));
    await this.search();
  }

  protected optionLabel(opt: SyCodeOption): string {
    return opt.codeName || opt.nameVi || opt.codeNo;
  }

  protected rowKey(r: RecEmployeeRow): string {
    return r.recAffirmNo || r.recInterviewNo || r.recEmployeeNo;
  }

  protected isPending(r: RecEmployeeRow): boolean {
    return (r.affirmFlag ?? '0') === '0';
  }

  protected statusLabel(flag?: string | null): string {
    switch (flag) {
      case '1':
        return this.i18n.t('ess.affirmApply.title.remark.tongguo', 'Thông qua');
      case '2':
        return this.i18n.t('ess.affirmApply.title.remark.foujue', 'Phủ quyết');
      default:
        return this.i18n.t('ess.affirmApply.title.remark.jinxingzhong', 'Đang tiến hành');
    }
  }

  protected async search(): Promise<void> {
    this.loading.set(true);
    try {
      const list = await this.service.getInterviewProcessList({
        key: this.searchKey(),
        finalEduCode: this.searchEdu() ?? undefined,
        interStatus: this.searchStatus(),
      });
      this.rows.set(list ?? []);
      this.scores = {};
      this.remarks = {};
      (list ?? []).forEach((r) => {
        const k = this.rowKey(r);
        this.scores[k] = r.score ?? '';
        this.remarks[k] = r.affirmRemark ?? '';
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
    this.pendingView().forEach((r) => (value ? next.add(this.rowKey(r)) : next.delete(this.rowKey(r))));
    this.checked.set(next);
  }

  protected toggleRow(key: string, value: boolean): void {
    const next = new Set(this.checked());
    if (value) next.add(key);
    else next.delete(key);
    this.checked.set(next);
  }

  protected openDetail(row: RecEmployeeRow): void {
    this.detailName.set(row.empName);
    this.detailNo.set(row.recEmployeeNo);
  }

  protected openAffirm(row: RecEmployeeRow): void {
    if (!row.recInterviewNo) {
      this.message.error(this.i18n.t('hrm.resumeSearch.weimianshi.k', 'Chưa phỏng vấn'));
      return;
    }
    this.affirmNo.set(row.recInterviewNo);
  }

  /** Duyệt (1) / Từ chối (2) các phiếu đã chọn. */
  protected confirmApprove(flag: '1' | '2'): void {
    const selected = this.rows().filter((r) => this.isPending(r) && this.checked().has(this.rowKey(r)));
    if (!selected.length) {
      this.message.error(
        this.i18n.t('hrm.interviewProcess.pleaseFirstSelectInformation.k', 'Vui lòng chọn thông tin trước!'),
      );
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('zxc.hr.viewEvaluate.title.SAVE_CONFIRM', 'Đồng ý lưu không?'),
      nzOnOk: async () => {
        this.saving.set(true);
        try {
          const res = await this.service.approveInterview(
            flag,
            selected.map((r) => {
              const k = this.rowKey(r);
              return {
                recInterviewNo: r.recInterviewNo,
                recAffirmNo: r.recAffirmNo,
                recEmployeeNo: r.recEmployeeNo,
                score: (this.scores[k] ?? '').trim() || null,
                remark: (this.remarks[k] ?? '').trim() || null,
              };
            }),
          );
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
