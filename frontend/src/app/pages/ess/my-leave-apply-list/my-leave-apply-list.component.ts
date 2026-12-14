import { CommonModule, formatDate } from '@angular/common';
import { Component, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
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
import { NzTagModule } from 'ng-zorro-antd/tag';

import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../../core/config/table-pagination.config';
import { I18nService } from '../../../i18n/i18n.service';
import { ApplyDetailModalComponent } from '../../../shared/apply-detail-modal/apply-detail-modal.component';
import { EssPersonalHeadComponent } from '../../../shared/ess-personal-head/ess-personal-head.component';
import { firstDayOfMonth, lastDayOfMonth, quickFilterRows, sortByDate, sortByNumber, sortByText } from '../../../shared/ess-list-utils';
import {
  AFFIRM_FLAG_PARENT_CODE,
  CANCELABLE_AFFIRM_FLAGS,
  LEAVE_TYPE_PARENT_CODE,
  MyLeaveApplyListService,
  MyLeaveApplyRow,
  SyCodeOption,
} from './my-leave-apply-list.service';

/** Mã loại nghỉ tính theo phút (JSP cũ: LEAVE_TYPE_CODE eq 141474) */
const MINUTE_LEAVE_CODE = '141474';

/**
 * Danh sách đơn nghỉ phép của chính NV - port ess/infoApplyAttendance/viewApplyAttendanceInfoList.jsp
 * (ApplyAttendanceCtroller#viewApplyAttendanceInfoList dự án cũ):
 * header cá nhân; lọc Loại nghỉ (SY_CODE 21) / Trạng thái duyệt (14014304) / Ngày công (mặc định tháng hiện tại,
 * tự tra cứu khi mở); Hủy bỏ (chỉ đơn 14014306/07/08, chặn khi công đã khóa) + Xin nghỉ phép;
 * bảng: loại (mở chi tiết duyệt), ngày xin, từ/đến, thời lượng (phút hoặc "x Ngày y Tiếng"),
 * lý do, trạng thái duyệt + xác nhận nhân sự, khóa công, người nhập. Lọc nhanh + sắp xếp như DataTables cũ.
 */
@Component({
  selector: 'app-my-leave-apply-list',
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
    NzTagModule,
  ],
  templateUrl: './my-leave-apply-list.component.html',
  styleUrl: './my-leave-apply-list.component.scss',
})
export class MyLeaveApplyListComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;

  @ViewChild('detailModal') detailModal!: ApplyDetailModalComponent;

  private readonly service = inject(MyLeaveApplyListService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  private readonly router = inject(Router);
  protected readonly i18n = inject(I18nService);

  protected readonly leaveTypeCode = signal<string | null>(null);
  protected readonly affirmFlag = signal<string | null>(null);
  protected readonly fromDate = signal<Date | null>(firstDayOfMonth());
  protected readonly toDate = signal<Date | null>(lastDayOfMonth());
  protected readonly quickFilter = signal('');

  protected readonly leaveTypeOptions = signal<SyCodeOption[]>([]);
  protected readonly affirmFlagOptions = signal<SyCodeOption[]>([]);

  protected readonly loading = signal(false);
  protected readonly rows = signal<MyLeaveApplyRow[]>([]);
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

  protected readonly sortLeaveType = sortByText<MyLeaveApplyRow>('leaveTypeName');
  protected readonly sortApplyDate = sortByDate<MyLeaveApplyRow>('applyDate');
  protected readonly sortFromDate = sortByDate<MyLeaveApplyRow>('leaveFromDate');
  protected readonly sortFromTime = sortByText<MyLeaveApplyRow>('leaveFromTimeOnly');
  protected readonly sortToDate = sortByDate<MyLeaveApplyRow>('leaveToDate');
  protected readonly sortToTime = sortByText<MyLeaveApplyRow>('leaveToTimeOnly');
  protected readonly sortLength = sortByNumber<MyLeaveApplyRow>('applyLength');
  protected readonly sortReason = sortByText<MyLeaveApplyRow>('leaveReason');
  protected readonly sortStatus = sortByText<MyLeaveApplyRow>('affirmFlagName');
  protected readonly sortLock = sortByText<MyLeaveApplyRow>('arFlag');
  protected readonly sortCreatedBy = sortByText<MyLeaveApplyRow>('createdBy');

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    void this.loadCodes();
    await this.search();
  }

  private async loadCodes(): Promise<void> {
    try {
      const [leaveTypes, affirmFlags] = await Promise.all([
        this.service.getCodeList(LEAVE_TYPE_PARENT_CODE),
        this.service.getCodeList(AFFIRM_FLAG_PARENT_CODE),
      ]);
      this.leaveTypeOptions.set(leaveTypes ?? []);
      this.affirmFlagOptions.set(affirmFlags ?? []);
    } catch {
      this.leaveTypeOptions.set([]);
      this.affirmFlagOptions.set([]);
    }
  }

  codeLabel(opt: SyCodeOption): string {
    return opt.codeName || opt.nameVi || opt.codeNo;
  }

  private toApiDate(value: Date | null): string | undefined {
    return value ? formatDate(value, 'yyyy-MM-dd', 'en-US') : undefined;
  }

  /** Thời lượng theo JSP: loại 141474 hiển thị phút; còn lại "[x Ngày] y Tiếng" theo số giờ công/ngày */
  formatDuration(row: MyLeaveApplyRow): string {
    const len = parseFloat(row.applyLength ?? '');
    if (isNaN(len)) return row.applyLength ?? '';
    if (String(row.leaveTypeCode) === MINUTE_LEAVE_CODE) {
      return `${len} ${this.i18n.t('ar.viewsummaryparameteritem.title.minite', 'Phút')}`;
    }
    const dh = parseFloat(row.dayHours ?? '');
    const hourText = this.i18n.t('ar.viewitemparameter.title.xiaoshi', 'Tiếng');
    if (isNaN(dh) || dh <= 0) return `${len} ${hourText}`;
    const days = Math.floor(len / dh);
    const hours = Math.round((len - days * dh) * 100) / 100;
    const dayPart = days >= 1 ? `${days} ${this.i18n.t('ar.viewitemparameter.title.dayofunit', 'Ngày')} ` : '';
    return `${dayPart}${hours} ${hourText}`;
  }

  /** Xác nhận nhân sự (CONFIRM_FLAG 0/1/2) hiển thị kèm trạng thái duyệt như JSP */
  confirmText(row: MyLeaveApplyRow): string {
    switch (String(row.confirmFlag ?? '')) {
      case '0':
        return this.i18n.t('ess.viewApply.title.notConfirmed', 'Chưa xác nhận');
      case '1':
        return this.i18n.t('ess.title.RENSHITONGGUO', 'Nhân sự phê duyệt');
      case '2':
        return this.i18n.t('ess.title.RENSHIFOUJUE', 'Nhân sự từ chối');
      default:
        return '';
    }
  }

  isLocked(row: MyLeaveApplyRow): boolean {
    const f = String(row.arFlag ?? '');
    return f === '-1' || f === '-2';
  }

  isCancelable(row: MyLeaveApplyRow): boolean {
    return CANCELABLE_AFFIRM_FLAGS.includes(String(row.affirmFlag));
  }

  isChecked(row: MyLeaveApplyRow): boolean {
    return this.checkedApplyNos().has(String(row.applyNo));
  }

  toggleRow(row: MyLeaveApplyRow, checked: boolean): void {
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
      const list = await this.service.getList({
        leaveTypeCode: this.leaveTypeCode() ?? undefined,
        affirmFlag: this.affirmFlag() ?? undefined,
        fromDate: this.toApiDate(this.fromDate()),
        toDate: this.toApiDate(this.toDate()),
      });
      this.rows.set(list ?? []);
      this.checkedApplyNos.set(new Set());
    } catch {
      this.rows.set([]);
      this.message.error(this.i18n.t('hem.alert.empinfo.not_find_relevant_data', 'Không tìm thấy dữ liệu!'));
    } finally {
      this.loading.set(false);
    }
  }

  openDetail(row: MyLeaveApplyRow): void {
    this.detailModal.open(row.applyNo, row.leaveTypeCode, null);
  }

  goApply(): void {
    this.router.navigateByUrl('/ess/infoApplyAttendance/viewSSTApplyAttendance');
  }

  /** delLeaveApplyCallback (JSP) */
  cancelSelected(): void {
    const set = this.checkedApplyNos();
    const selected = this.rows().filter((r) => set.has(String(r.applyNo)));
    if (!selected.length) {
      this.message.error(
        this.i18n.t('alert.message.ess.affirmApply.chooseApplyRecordFirstForBatch', 'Lựa chọn danh sách đăng ký sau đó thực hiện hàng loạt!'),
      );
      return;
    }
    if (selected.some((r) => this.isLocked(r))) {
      this.message.info(this.i18n.t('ar.viewApplyAttenanceManagentInfoList.BAOHANKAOQINGUANBIDESHIJIAN.b', 'Bao gồm thời gian chốt công'));
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('ar.viewApplyAttenanceManagentInfoList.QUEDINGPILIANGQUXIAOMA.b', 'Đồng ý hủy bỏ không?'),
      nzOnOk: () => this.doCancel(selected.map((r) => String(r.applyNo))),
    });
  }

  private async doCancel(applyNos: string[]): Promise<void> {
    try {
      const res = await this.service.cancel(applyNos);
      if (res.success) {
        this.message.success(this.i18n.t(res.messageKey || 'alert.message.QUXIAOCHENGGONG.b', 'Hủy bỏ thành công'));
        await this.search();
      } else {
        this.message.error(this.i18n.t(res.messageKey || 'alert.message.QUXIAOSHIBAI.b', res.error || 'Hủy bỏ thất bại'));
      }
    } catch {
      this.message.error(this.i18n.t('alert.message.QUXIAOSHIBAI.b', 'Hủy bỏ thất bại'));
    }
  }
}
