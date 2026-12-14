import { CommonModule } from '@angular/common';
import { Component, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';

import { TABLE_PAGE_SIZE_OPTIONS } from '../../../core/config/table-pagination.config';
import { I18nService } from '../../../i18n/i18n.service';
import { ApplyDetailModalComponent } from '../../../shared/apply-detail-modal/apply-detail-modal.component';
import { EssPersonalHeadComponent } from '../../../shared/ess-personal-head/ess-personal-head.component';
import { firstDayOfMonth, lastDayOfMonth, quickFilterRows, sortByDate, sortByText, toDdMmYyyy } from '../../../shared/ess-list-utils';
import { ApplyLeaveInfoListService, CANCELLABLE_AFFIRM_FLAGS, CardApplyRow, SyCodeOption } from './apply-leave-info-list.service';

/**
 * Xem đơn chấm công bất thường của chính NV - port ess/infoApplyLeave/viewApplyLeaveInfoList.jsp
 * (InfoApplyLeaveCtroller#viewApplyLeaveInfoList dự án cũ):
 * header cá nhân; lọc Ngày bắt đầu/kết thúc (mặc định tháng hiện tại, tự tra cứu) + Trạng thái duyệt;
 * Hủy bỏ (chỉ đơn 14014306/07/08); bảng: ngày công, phân loại (mở chi tiết duyệt - modal dùng chung
 * variant attendanceEx thay cho viewAttendanceEx), giờ quẹt thẻ, thời gian xin, ca, giờ làm việc,
 * lý do, trạng thái duyệt (+ nhân sự duyệt/từ chối). Lọc nhanh + sắp xếp như DataTables cũ.
 */
@Component({
  selector: 'app-apply-leave-info-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ApplyDetailModalComponent,
    EssPersonalHeadComponent,
    NzButtonModule,
    NzCardModule,
    NzCheckboxModule,
    NzDatePickerModule,
    NzFormModule,
    NzIconModule,
    NzInputModule,
    NzModalModule,
    NzSelectModule,
    NzTableModule,
  ],
  templateUrl: './apply-leave-info-list.component.html',
  styleUrl: './apply-leave-info-list.component.scss',
})
export class ApplyLeaveInfoListComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;

  @ViewChild('detailModal') detailModal!: ApplyDetailModalComponent;

  private readonly service = inject(ApplyLeaveInfoListService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  protected readonly i18n = inject(I18nService);

  protected readonly startDate = signal<Date | null>(firstDayOfMonth());
  protected readonly endDate = signal<Date | null>(lastDayOfMonth());
  protected readonly affirmFlag = signal<string | null>(null);
  protected readonly quickFilter = signal('');
  protected readonly affirmFlagOptions = signal<SyCodeOption[]>([]);

  protected readonly loading = signal(false);
  protected readonly rows = signal<CardApplyRow[]>([]);
  protected readonly checkedApplyNos = signal<Set<string>>(new Set());

  protected readonly filteredRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));
  private readonly cancelableRows = computed(() => this.filteredRows().filter((r) => this.isCancelable(r)));
  protected readonly allChecked = computed(() => {
    const list = this.cancelableRows();
    const set = this.checkedApplyNos();
    return list.length > 0 && list.every((r) => set.has(String(r.applyNo)));
  });
  protected readonly indeterminate = computed(
    () => !this.allChecked() && this.cancelableRows().some((r) => this.checkedApplyNos().has(String(r.applyNo))),
  );

  protected readonly sortArDate = sortByDate<CardApplyRow>('arDateStr');
  protected readonly sortItem = sortByText<CardApplyRow>('itemName');
  protected readonly sortClock = sortByText<CardApplyRow>('indoorTime');
  protected readonly sortFrom = sortByDate<CardApplyRow>('fromTime');
  protected readonly sortShift = sortByText<CardApplyRow>('shiftName');
  protected readonly sortShiftTime = sortByDate<CardApplyRow>('shiftStartTime');
  protected readonly sortReason = sortByText<CardApplyRow>('applyReason');
  protected readonly sortStatus = sortByText<CardApplyRow>('affirmFlagName');

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    void this.loadAffirmFlags();
    await this.search();
  }

  private async loadAffirmFlags(): Promise<void> {
    try {
      this.affirmFlagOptions.set((await this.service.getAffirmFlagOptions()) ?? []);
    } catch {
      this.affirmFlagOptions.set([]);
    }
  }

  codeLabel(opt: SyCodeOption): string {
    return opt.codeName || opt.nameVi || opt.codeNo;
  }

  isCancelable(row: CardApplyRow): boolean {
    return CANCELLABLE_AFFIRM_FLAGS.includes(String(row.affirmFlag));
  }

  isChecked(row: CardApplyRow): boolean {
    return this.checkedApplyNos().has(String(row.applyNo));
  }

  toggleRow(row: CardApplyRow, checked: boolean): void {
    const set = new Set(this.checkedApplyNos());
    if (checked) set.add(String(row.applyNo));
    else set.delete(String(row.applyNo));
    this.checkedApplyNos.set(set);
  }

  toggleAll(checked: boolean): void {
    const set = new Set(this.checkedApplyNos());
    this.cancelableRows().forEach((r) => (checked ? set.add(String(r.applyNo)) : set.delete(String(r.applyNo))));
    this.checkedApplyNos.set(set);
  }

  async search(): Promise<void> {
    this.loading.set(true);
    try {
      const list = await this.service.getMyList(
        this.affirmFlag() ?? undefined,
        toDdMmYyyy(this.startDate()),
        toDdMmYyyy(this.endDate()),
      );
      this.rows.set(list ?? []);
      this.checkedApplyNos.set(new Set());
    } catch {
      this.rows.set([]);
      this.message.error(this.i18n.t('hem.alert.empinfo.not_find_relevant_data', 'Không tìm thấy dữ liệu!'));
    } finally {
      this.loading.set(false);
    }
  }

  openDetail(row: CardApplyRow): void {
    this.detailModal.open(row.applyNo, row.itemNo, null);
  }

  /** delLeaveApplyCallback (JSP) */
  cancelSelected(): void {
    const applyNos = Array.from(this.checkedApplyNos());
    if (!applyNos.length) {
      this.message.error(
        this.i18n.t('alert.message.ess.affirmApply.chooseApplyRecordFirstForBatch', 'Lựa chọn danh sách đăng ký sau đó thực hiện hàng loạt!'),
      );
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('ar.viewApplyAttenanceManagentInfoList.QUEDINGPILIANGQUXIAOMA.b', 'Đồng ý hủy bỏ không?'),
      nzOnOk: () => this.doCancel(applyNos),
    });
  }

  private async doCancel(applyNos: string[]): Promise<void> {
    try {
      const res = await this.service.cancel(applyNos);
      if (res.success) {
        this.message.success(
          this.i18n.t(res.messageKey || 'alert.message.abnormalAttendanceDeleteBatchSuccess.b', 'Xóa hàng loạt xin xác nhận quẹt thẻ thành công!'),
        );
        await this.search();
      } else {
        this.message.error(
          this.i18n.t(res.messageKey || 'alert.message.abnormalAttendanceDeleteBatchFail.b', res.error || 'Hủy bỏ thất bại'),
        );
      }
    } catch {
      this.message.error(this.i18n.t('alert.message.abnormalAttendanceDeleteBatchFail.b', 'Hủy bỏ thất bại'));
    }
  }
}
