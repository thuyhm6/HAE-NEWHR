import { CommonModule } from '@angular/common';
import { Component, ElementRef, EventEmitter, Input, Output, ViewChild, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTagModule } from 'ng-zorro-antd/tag';

import { I18nService } from '../../i18n/i18n.service';
import {
  AffirmContext,
  ApplyDetailInfo,
  ApplyDetailModalService,
  ApplyDetailResponse,
  ApplyDetailVariant,
  ApprovalRow,
} from './apply-detail-modal.service';

interface I18nLabel {
  key: string;
  fallback: string;
}

/** Phân loại duyệt theo SY_AFFIRM_EMAIL.AFFIRM_TYPE. */
const AFFIRM_TYPE_LABELS: Record<string, I18nLabel> = {
  '1': { key: 'adm.affirmType.approve', fallback: 'Duyệt' },
  '2': { key: 'adm.affirmType.agree', fallback: 'Hiệp nghị' },
  '3': { key: 'adm.affirmType.notice', fallback: 'Thông báo' },
  '4': { key: 'adm.affirmType.propose', fallback: 'Đề xuất' },
};

/** Trạng thái xác nhận HR (CONFIRM_FLAG của đơn) - dòng affirmLevel = 100. */
const CONFIRM_FLAG_LABELS: Record<string, I18nLabel & { color: string }> = {
  '0': { key: 'arOtf.confirmFlag.notConfirmed', fallback: 'Chưa xác nhận', color: 'default' },
  '1': { key: 'arOtf.confirmFlag.confirmed', fallback: 'Đã xác nhận', color: 'green' },
  '2': { key: 'arOtf.confirmFlag.rejected', fallback: 'Từ chối', color: 'red' },
};

/** Thứ trong tuần theo Date.getDay() (0 = Chủ nhật). */
const WEEKDAY_LABELS: I18nLabel[] = [
  { key: 'adm.week.0', fallback: 'Chủ nhật' },
  { key: 'adm.week.1', fallback: 'Thứ 2' },
  { key: 'adm.week.2', fallback: 'Thứ 3' },
  { key: 'adm.week.3', fallback: 'Thứ 4' },
  { key: 'adm.week.4', fallback: 'Thứ 5' },
  { key: 'adm.week.5', fallback: 'Thứ 6' },
  { key: 'adm.week.6', fallback: 'Thứ 7' },
];

/** CSS cho bản in (iframe ẩn - không kế thừa style NG-ZORRO). */
const ADM_PRINT_CSS = `
  body { font-family: Arial, sans-serif; font-size: 12px; margin: 16px; color: #000; }
  .adm-print-title { text-align: center; font-weight: bold; font-size: 15px; margin: 8px 0 16px; }
  .adm-section-title { font-weight: bold; margin: 14px 0 6px; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 8px; }
  th, td { border: 1px solid #999; padding: 4px 6px; }
  th { background: #f0f0f0; font-weight: bold; }
  .adm-label { text-align: right; }
  .adm-center, [align="center"] { text-align: center; }
  .ant-tag { border: none !important; padding: 0 !important; background: none !important; color: #000 !important; }
  .ant-table-placeholder, .ant-spin-dot { display: none; }
  input { border: none; font: inherit; }
`;

/**
 * Modal "Chi tiết đơn" dùng chung cho các loại đơn: tăng ca (ot / otOver), nghỉ phép
 * (leave), chấm công bất thường (attendanceEx) - port từ ess/infoApply/viewApprovaledOt.html,
 * viewApprovaledLeave.html, viewAttendanceEx.html. Bố cục tham khảo dự án HVV-VHR
 * (shared/ot-apply-detail, leave-apply-detail): Tiêu đề/Người xin phép → Trình tự duyệt
 * (tag trạng thái có màu) → Thông tin nhân viên → Thông tin xin phép, có nút In.
 *
 * Cách dùng: đặt `<app-apply-detail-modal #otModal variant="ot" (approved)="reload()">`
 * trong template trang cha, rồi gọi `otModal.open(applyNo, applyType, ctx)`.
 */
@Component({
  selector: 'app-apply-detail-modal',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NzButtonModule,
    NzIconModule,
    NzInputModule,
    NzModalModule,
    NzSpinModule,
    NzTableModule,
    NzTagModule,
  ],
  templateUrl: './apply-detail-modal.component.html',
  styleUrl: './apply-detail-modal.component.scss',
})
export class ApplyDetailModalComponent {
  @Input({ required: true }) variant!: ApplyDetailVariant;
  @Output() approved = new EventEmitter<void>();

  @ViewChild('admPrintArea') private printArea?: ElementRef<HTMLElement>;

  private readonly service = inject(ApplyDetailModalService);
  private readonly message = inject(NzMessageService);
  protected readonly i18n = inject(I18nService);

  protected readonly visible = signal(false);
  protected readonly loading = signal(false);
  protected readonly submitting = signal(false);
  protected readonly detail = signal<ApplyDetailResponse | null>(null);
  protected readonly opinionText = signal('');
  private ctx: AffirmContext | null = null;
  /** Bộ đếm request - bỏ qua response cũ nếu người dùng mở đơn khác trước khi đơn trước tải xong. */
  private requestSeq = 0;

  /** true cho cả 'ot' và 'otOver' - 2 biến thể dùng chung field otInfo. */
  protected get isOtLike(): boolean {
    return this.variant === 'ot' || this.variant === 'otOver';
  }

  get info(): ApplyDetailInfo {
    const d = this.detail();
    return (this.isOtLike ? d?.otInfo : d?.leaveInfo) ?? {};
  }

  get hasInfo(): boolean {
    const d = this.detail();
    return !!(this.isOtLike ? d?.otInfo : d?.leaveInfo);
  }

  get employeeInfo(): ApplyDetailInfo {
    return this.detail()?.employeeInfo ?? this.info;
  }

  get approvalList(): ApprovalRow[] {
    return this.detail()?.approvalList ?? [];
  }

  get typeLabel(): string {
    return this.isOtLike
      ? this.info.otTypeName || this.i18n.t('arOtf.applyOt', 'Xin tăng ca')
      : this.info.leaveTypeName || this.i18n.t('applyAtt.applyTitleFallback', 'Xin nghỉ phép');
  }

  /**
   * Tiêu đề + người xin phép: ưu tiên TITLE / APPLY_PERSON_INFO của dòng phê duyệt đầu tiên
   * (giống viewAffirmList[0] bản gốc); không có thì tự ghép từ thông tin đơn.
   */
  get header(): { title: string; applicant: string } {
    const first = this.approvalList.find((a) => a.title || a.applyPersonInfo);
    return {
      title: first?.title || this.buildTitleLine(),
      applicant: first?.applyPersonInfo || this.buildApplicantLine(),
    };
  }

  get durationText(): string {
    const hourUnit = this.i18n.t('applyAtt.hour', 'Giờ');
    if (this.isOtLike) {
      const h = this.info.otApplyHour;
      return h ? `${h} ${hourUnit}` : '';
    }
    if (this.variant === 'leave') {
      return this.formatDuration(this.info.applyLength, this.info.dayHours);
    }
    const len = this.info.applyLength;
    return len ? `${len} ${hourUnit}` : '';
  }

  get canAffirm(): boolean {
    return !!(this.ctx?.fromApprovalEmail && this.ctx?.affirmPersonId && String(this.ctx?.affirmFlag) === '0');
  }

  private buildTitleLine(): string {
    const localName = this.info.localName ?? '';
    const typeName = (this.isOtLike ? this.info.otTypeName : this.info.leaveTypeName) ?? '';
    const from = this.isOtLike ? this.fmtDate(this.info.detailFromDateTime) : (this.info.leaveFromTime ?? '');
    const to = this.isOtLike ? this.fmtDate(this.info.detailToDateTime) : (this.info.leaveToTime ?? '');
    if (!typeName && !localName && !from && !to) return '';
    return `${typeName}/Apply(${localName})[Date: ${from} ~ ${to}]`;
  }

  private buildApplicantLine(): string {
    const e = this.employeeInfo;
    const parts = [e.localName, e.postGradeName, e.deptName].filter((x) => !!x);
    return parts.join('/');
  }

  private formatDuration(applyLength?: string, dayHours?: string): string {
    const len = parseFloat(applyLength ?? '');
    const dh = parseFloat(dayHours ?? '');
    if (isNaN(len) || isNaN(dh) || dh === 0) {
      return applyLength ?? '';
    }
    const days = Math.floor(len / dh);
    const hours = Math.round((len - days * dh) * 100) / 100;
    let text = '';
    if (days > 0) text += `${days} ${this.i18n.t('applyAtt.day', 'Ngày')}`;
    if (hours > 0) text += (text ? ' ' : '') + `${hours} ${this.i18n.t('applyAtt.hour', 'Giờ')}`;
    return text || String(len);
  }

  approvalStt(row: ApprovalRow, idx: number): string {
    const stt = row.affirmLevel ?? idx + 1;
    return String(stt) === '100' ? 'HR' : String(stt);
  }

  affirmTypeLabel(row: ApprovalRow): string {
    if (String(row.affirmLevel) === '100') return 'HR';
    const label = AFFIRM_TYPE_LABELS[String(row.affirmType ?? '')] ?? AFFIRM_TYPE_LABELS['1'];
    return this.i18n.t(label.key, label.fallback);
  }

  /** Trạng thái duyệt theo AFFIRM_TYPE + AFFIRM_FLAG (đúng nhánh c:choose của JSP bản gốc). */
  statusOf(row: ApprovalRow): { label: string; color: string } {
    const t = (key: string, fallback: string) => this.i18n.t(key, fallback);
    const flag = String(row.affirmFlag ?? '');
    if (String(row.affirmLevel) === '100') {
      const c = CONFIRM_FLAG_LABELS[flag] ?? CONFIRM_FLAG_LABELS['0'];
      return { label: t(c.key, c.fallback), color: c.color };
    }
    switch (String(row.affirmType ?? '')) {
      case '3':
        return flag === '0'
          ? { label: t('adm.status.notAnnounced', 'Chưa thông báo'), color: 'default' }
          : { label: t('adm.status.announced', 'Đã thông báo'), color: 'blue' };
      case '4':
        return flag === '2'
          ? { label: t('applyAtt.affirmFlag.cancelled', 'Đã hủy'), color: 'default' }
          : { label: t('adm.status.submitted', 'Đã nộp'), color: 'blue' };
      default:
        if (flag === '0') return { label: t('applyAtt.affirmFlag.waiting', 'Chờ duyệt'), color: 'gold' };
        if (flag === '1') return { label: t('applyAtt.affirmFlag.approved', 'Đã duyệt'), color: 'green' };
        return { label: t('common.rejected', 'Từ chối'), color: 'red' };
    }
  }

  isPendingRow(row: ApprovalRow): boolean {
    return this.canAffirm && row.affirmPersonId === this.ctx?.affirmPersonId && String(row.affirmFlag) === '0';
  }

  /** 'yyyy-MM-dd[ HH:mm]' -> 'dd/MM/yyyy[ HH:mm]'; giá trị đã đúng định dạng thì giữ nguyên. */
  fmtDate(value: string | null | undefined): string {
    if (!value || value.length < 10 || value.charAt(4) !== '-') return value ?? '';
    const [y, m, d] = value.substring(0, 10).split('-');
    return `${d}/${m}/${y}${value.substring(10)}`;
  }

  /** Thứ trong tuần của ngày 'yyyy-MM-dd'. */
  weekday(value: string | null | undefined): string {
    if (!value || value.length < 10 || value.charAt(4) !== '-') return '';
    const [y, m, d] = value.substring(0, 10).split('-').map(Number);
    const label = WEEKDAY_LABELS[new Date(y, m - 1, d).getDay()];
    return label ? this.i18n.t(label.key, label.fallback) : '';
  }

  async open(applyNo: string | undefined, applyType: string | undefined, ctx: AffirmContext | null): Promise<void> {
    if (!applyNo) {
      this.message.warning(this.i18n.t('applyAtt.msg.noApplyNo', 'Không tìm thấy số đơn để xem chi tiết'));
      return;
    }
    const seq = ++this.requestSeq;
    this.ctx = ctx;
    this.opinionText.set('');
    this.detail.set(null);
    this.loading.set(true);
    this.visible.set(true);
    try {
      const res = await this.service.getDetail(this.variant, applyNo, applyType);
      if (seq === this.requestSeq) {
        this.detail.set(res);
      }
    } catch {
      if (seq === this.requestSeq) {
        this.message.error(this.i18n.t('applyAtt.loadFailed', 'Tải dữ liệu thất bại'));
      }
    } finally {
      if (seq === this.requestSeq) {
        this.loading.set(false);
      }
    }
  }

  close(): void {
    this.visible.set(false);
  }

  /** In nội dung chi tiết - ghi HTML vào iframe ẩn rồi gọi print() (cùng cách làm với HVV-VHR). */
  print(): void {
    const html = this.printArea?.nativeElement.innerHTML;
    if (!html) return;
    const iframe = document.createElement('iframe');
    iframe.style.cssText = 'position:fixed;width:0;height:0;border:none;visibility:hidden;';
    document.body.appendChild(iframe);
    const win = iframe.contentWindow;
    if (!win) {
      document.body.removeChild(iframe);
      return;
    }
    win.document.open();
    win.document.write(
      `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>${ADM_PRINT_CSS}</style></head><body>${html}</body></html>`,
    );
    win.document.close();
    win.onafterprint = () => iframe.remove();
    setTimeout(() => {
      win.focus();
      win.print();
    }, 300);
  }

  async doAffirm(flag: 1 | 2): Promise<void> {
    if (!this.ctx || this.submitting()) {
      return;
    }
    const content = this.opinionText().trim() || (flag === 1 ? 'Ok' : 'Reject');
    this.submitting.set(true);
    try {
      const res = await this.service.executeAffirm([
        {
          applyNo: this.ctx.applyNo,
          applyType: this.ctx.applyType,
          applyFlag: this.ctx.applyFlag,
          affirmLevel: this.ctx.affirmLevel,
          flag,
          affirmContent: content,
        },
      ]);
      this.visible.set(false);
      if (res.success) {
        this.approved.emit();
      } else {
        this.message.error(res.message || this.i18n.t('vae.msg.executeFail', 'Có lỗi xảy ra trong quá trình xử lý.'));
      }
    } catch {
      this.message.error(this.i18n.t('vae.msg.executeFail', 'Có lỗi xảy ra trong quá trình xử lý.'));
    } finally {
      this.submitting.set(false);
    }
  }
}
