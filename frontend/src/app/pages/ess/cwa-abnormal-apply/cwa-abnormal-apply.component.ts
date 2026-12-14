import { CommonModule, formatDate } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalService } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';

import { TABLE_PAGE_SIZE_OPTIONS } from '../../../core/config/table-pagination.config';
import { I18nService } from '../../../i18n/i18n.service';
import { EssPersonalHeadComponent } from '../../../shared/ess-personal-head/ess-personal-head.component';
import { EssPersonalHeadInfo } from '../../../shared/ess-personal-head/ess-personal-head.service';
import { firstDayOfMonth, lastDayOfMonth, parseDdMmYyyy, quickFilterRows, toDdMmYyyy } from '../../../shared/ess-list-utils';
import { CwaAbnormalApplyService, CwaAbnormalRow, CwaApplyItem } from './cwa-abnormal-apply.service';

const HOUR_OPTIONS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
/** JSP gốc chỉ có phút 00 / 30 (cả thanh "Toàn bộ phản ánh" và từng dòng) */
const MINUTE_OPTIONS = ['00', '30'];

interface CwaRowVm {
  pkNo: string;
  personId: string;
  empId: string;
  itemNo: string;
  itemName: string;
  /** DD/MM/YYYY */
  arDateStr: string;
  indoorTime: string;
  outdoorTime: string;
  /** LOCK_YN = 'N' mới được chọn xin phép */
  selectable: boolean;
  checked: boolean;
  inDate: Date | null;
  inHour: string;
  inMinute: string;
  outDate: Date | null;
  outHour: string;
  outMinute: string;
  remark: string;
}

/**
 * Xin phép chấm công bất thường của chính NV (người duyệt theo dây chuyền mặc định) -
 * port ess/infoApply/viewShowCwaAbnormalApply.jsp (Hanwha_HAE, InfoApplyCtroller#viewShowCwaAbnormalApplyList):
 * header cá nhân; lọc Ngày bắt đầu/kết thúc (mặc định tháng hiện tại, tự tra cứu khi mở);
 * thanh "Thực hiện tất cả" gán ngày + giờ + phút Vào/Ra (mặc định 08:00 / 17:00) cho các dòng đã chọn;
 * mỗi dòng: chỉ chọn được khi chưa khóa (LOCK_YN = N), ngày + giờ (00-23) + phút (00/30) mặc định theo ca,
 * lý do, danh sách người duyệt mặc định (loại 218197). Xin phép có xác nhận trước khi gửi.
 * Không chọn "Lọc nhanh" theo JSP; giữ state từng dòng trong signal nên chuyển trang không mất dữ liệu nhập.
 */
@Component({
  selector: 'app-cwa-abnormal-apply',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NzButtonModule,
    NzCardModule,
    NzCheckboxModule,
    NzDatePickerModule,
    NzFormModule,
    NzIconModule,
    NzInputModule,
    NzSelectModule,
    NzTableModule,
    EssPersonalHeadComponent,
  ],
  templateUrl: './cwa-abnormal-apply.component.html',
  styleUrl: './cwa-abnormal-apply.component.scss',
})
export class CwaAbnormalApplyComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly hourOptions = HOUR_OPTIONS;
  protected readonly minuteOptions = MINUTE_OPTIONS;

  private readonly service = inject(CwaAbnormalApplyService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  protected readonly i18n = inject(I18nService);

  protected readonly startDate = signal<Date | null>(firstDayOfMonth());
  protected readonly endDate = signal<Date | null>(lastDayOfMonth());
  protected readonly quickFilter = signal('');

  /** Thanh "Thực hiện tất cả" (fromTime_date / toTime_date ... ở JSP) */
  protected readonly allInDate = signal<Date | null>(null);
  protected readonly allInHour = signal('08');
  protected readonly allInMinute = signal('00');
  protected readonly allOutDate = signal<Date | null>(null);
  protected readonly allOutHour = signal('17');
  protected readonly allOutMinute = signal('00');

  protected readonly loading = signal(false);
  protected readonly submitting = signal(false);
  protected readonly rows = signal<CwaRowVm[]>([]);
  /** Dây chuyền duyệt mặc định (getAffirmor_Ex) - giống nhau cho mọi dòng vì cùng NV */
  protected readonly approverLines = signal<string[]>([]);
  private approverCount = 0;

  protected readonly filteredRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));
  protected readonly selectableRows = computed(() => this.filteredRows().filter((r) => r.selectable));
  protected readonly allChecked = computed(() => {
    const list = this.selectableRows();
    return list.length > 0 && list.every((r) => r.checked);
  });
  protected readonly indeterminate = computed(() => !this.allChecked() && this.selectableRows().some((r) => r.checked));

  private me: EssPersonalHeadInfo = {};

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    await this.search();
  }

  onPersonLoaded(info: EssPersonalHeadInfo): void {
    this.me = info ?? {};
    void this.loadApprovers();
  }

  async search(): Promise<void> {
    this.loading.set(true);
    try {
      const list = await this.service.getList(toDdMmYyyy(this.startDate()) ?? '', toDdMmYyyy(this.endDate()) ?? '');
      this.rows.set((list ?? []).map((r) => this.toRowVm(r)));
    } catch {
      this.rows.set([]);
      this.message.error(this.i18n.t('hem.alert.empinfo.not_find_relevant_data', 'Không tìm thấy dữ liệu!'));
    } finally {
      this.loading.set(false);
    }
  }

  private async loadApprovers(): Promise<void> {
    if (!this.me.personId) return;
    try {
      const list = (await this.service.getApprovers(this.me.personId)) ?? [];
      const approvers = list.filter((a) => String(a.affirmLevel) !== '0');
      this.approverCount = approvers.length;
      this.approverLines.set(approvers.map((a, i) => `${i + 1}[${a.empId ?? ''}]${a.localName ?? ''}`));
    } catch {
      this.approverCount = 0;
      this.approverLines.set([]);
    }
  }

  private toRowVm(r: CwaAbnormalRow): CwaRowVm {
    const fixMinute = (m?: string) => (m && MINUTE_OPTIONS.includes(m) ? m : '00');
    const fixHour = (h?: string, def = '00') => (h && HOUR_OPTIONS.includes(h) ? h : def);
    return {
      pkNo: r.pkNo ?? '',
      personId: r.personId ?? '',
      empId: r.empId ?? '',
      itemNo: r.itemNo ?? '',
      itemName: r.itemName || r.itemNo || '',
      arDateStr: r.arDateStr ?? '',
      indoorTime: r.indoorTime || '**:**',
      outdoorTime: r.outdoorTime || '**:**',
      selectable: (r.lockYn ?? 'N') === 'N',
      checked: false,
      inDate: parseDdMmYyyy(r.shiftStartYyyy),
      inHour: fixHour(r.shiftStartHh),
      inMinute: fixMinute(r.shiftStartMi),
      outDate: parseDdMmYyyy(r.shiftEndYyyy),
      outHour: fixHour(r.shiftEndHh),
      outMinute: fixMinute(r.shiftEndMi),
      remark: '',
    };
  }

  updateRow(pkNo: string, patch: Partial<CwaRowVm>): void {
    this.rows.update((rows) => rows.map((r) => (r.pkNo === pkNo ? { ...r, ...patch } : r)));
  }

  toggleAll(checked: boolean): void {
    const keys = new Set(this.selectableRows().map((r) => r.pkNo));
    this.rows.update((rows) => rows.map((r) => (keys.has(r.pkNo) ? { ...r, checked } : r)));
  }

  /** check_all (JSP): gán ngày/giờ/phút Vào/Ra cho các dòng ĐÃ CHỌN */
  applyAll(): void {
    if (!this.rows().some((r) => r.checked)) {
      this.message.error(this.i18n.t('ess.infoApply.PLEASE_SELECT_OPERTE.Z', 'Xin chọn đối tượng cần thực hiện'));
      return;
    }
    const patch: Partial<CwaRowVm> = {
      inDate: this.allInDate(),
      inHour: this.allInHour(),
      inMinute: this.allInMinute(),
      outDate: this.allOutDate(),
      outHour: this.allOutHour(),
      outMinute: this.allOutMinute(),
    };
    this.rows.update((rows) => rows.map((r) => (r.checked ? { ...r, ...patch } : r)));
  }

  /** f_viewardetail_add (JSP) */
  submit(): void {
    const selected = this.rows().filter((r) => r.checked);
    if (!selected.length) {
      this.message.error(this.i18n.t('ess.infoApply.PLEASE_SELECT_OPERTE.Z', 'Xin chọn đối tượng cần thực hiện'));
      return;
    }
    if (selected.some((r) => !r.inDate || !r.outDate)) {
      this.message.error(this.i18n.t('ess.infoApply.PLEASE_SELECT_CORRECT_TIME.Z', 'Xin chọn thời gian chính xác'));
      return;
    }
    if (this.approverCount === 0) {
      this.message.error(
        this.i18n.t('ar.alert.message.viewApplyAttenanceManagentInfoList.noAffirmNoApply', 'Không có người duyệt, không thể xin'),
      );
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('ar.alert.message.viewArAnnualStandard.consubmit', 'Đồng ý lưu không?'),
      nzOnOk: () => this.doSubmit(selected),
    });
  }

  private async doSubmit(selected: CwaRowVm[]): Promise<void> {
    const items: CwaApplyItem[] = selected.map((row) => {
      const from = this.combine(row.inDate, row.inHour, row.inMinute);
      const to = this.combine(row.outDate, row.outHour, row.outMinute);
      return {
        applyNo: row.pkNo,
        personId: row.personId || this.me.personId || '',
        localName: this.me.localName ?? '',
        itemNo: row.itemNo,
        arDateStr: this.toArDateStrParam(row.arDateStr),
        fromDateTime: from ? formatDate(from, 'yyyy/MM/dd HH:mm', 'en-US') : '',
        toDateTime: to ? formatDate(to, 'yyyy/MM/dd HH:mm', 'en-US') : '',
        workHour: from && to && to > from ? ((to.getTime() - from.getTime()) / 3600000).toFixed(2) : '0',
        remark: row.remark,
      };
    });
    this.submitting.set(true);
    try {
      const res = await this.service.submit(items);
      if (res.success) {
        this.message.success(this.i18n.t('alert.message.abnormalAttendanceApplySuccess.b', 'Xin xác nhận quẹt thẻ thành công!'));
        await this.search();
      } else {
        this.message.error(res.error || this.i18n.t('alert.message.abnormalAttendanceApplyFail.b', 'Xin xác nhận quẹt thẻ thất bại!'));
      }
    } catch {
      this.message.error(this.i18n.t('alert.message.abnormalAttendanceApplyFail.b', 'Xin xác nhận quẹt thẻ thất bại!'));
    } finally {
      this.submitting.set(false);
    }
  }

  private combine(date: Date | null, hh: string, mi: string): Date | null {
    if (!date) return null;
    const d = new Date(date);
    d.setHours(Number(hh), Number(mi), 0, 0);
    return d;
  }

  /** DD/MM/YYYY -> YYYY/MM/DD (định dạng gốc AR_DATE_STR, insertCardApply / AR_GET_ATT_EX_CLASH cần) */
  private toArDateStrParam(dmy: string): string {
    const p = dmy.split('/');
    return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : dmy;
  }
}
