import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTabsModule } from 'ng-zorro-antd/tabs';

import { I18nService } from '../../../i18n/i18n.service';
import { AttendanceExForBatchService, SyCodeOption } from '../../ess/attendance-ex-for-batch/attendance-ex-for-batch.service';
import { FEEDBACK_TYPE_PARENT_CODE, FeedbackComplaintResponse, FeedbackComplaintsService } from './feedback-complaints.service';

/** Người phụ trách tiếp nhận góp ý - dữ liệu cố định trong viewFeedbackComplaints.jsp bản cũ. */
interface FeedbackContact {
  no: number;
  name: string;
  positionKey: string;
  positionFallback: string;
  phone: string;
  email: string;
}

const FEEDBACK_CONTACTS: FeedbackContact[] = [
  {
    no: 1,
    name: 'Hoàng Thị Diệu Hồng',
    positionKey: 'sys.notice.feedback.guide.staff.position1',
    positionFallback: 'Trưởng phòng Nhân sự',
    phone: '0967324898',
    email: 'dieuhong01@hanwha.com',
  },
  {
    no: 2,
    name: 'Mr. ko JaeGyun',
    positionKey: 'sys.notice.feedback.guide.staff.position2',
    positionFallback: 'Giám đốc Hành chính – Nhân sự',
    phone: '0986979740',
    email: 'kojaegyun@hanwha.com',
  },
];

/**
 * Trung tâm Góp ý / Khiếu nại - port lại từ sys/notice/viewFeedbackComplaints.jsp (dự án Hanwha_HAE cũ).
 * 3 tab: Giới thiệu trung tâm, Hướng dẫn gửi khiếu nại/góp ý (kèm người phụ trách), Gửi góp ý/khiếu nại
 * (loại - SY_CODE 14014426, tiêu đề, nội dung; gửi xong xóa trắng form như bản cũ).
 * Tái sử dụng danh mục mã: AttendanceExForBatchService.getCodeList.
 */
@Component({
  selector: 'app-feedback-complaints',
  standalone: true,
  imports: [CommonModule, FormsModule, NzButtonModule, NzCardModule, NzIconModule, NzInputModule, NzSelectModule, NzTabsModule],
  templateUrl: './feedback-complaints.component.html',
  styleUrl: './feedback-complaints.component.scss',
})
export class FeedbackComplaintsComponent implements OnInit {
  private readonly service = inject(FeedbackComplaintsService);
  private readonly codeService = inject(AttendanceExForBatchService);
  private readonly message = inject(NzMessageService);
  protected readonly i18n = inject(I18nService);

  protected readonly contacts = FEEDBACK_CONTACTS;
  protected readonly tabIndex = signal(0);
  protected readonly typeOptions = signal<SyCodeOption[]>([]);

  protected readonly feedbackType = signal<string | null>(null);
  protected readonly title = signal('');
  protected readonly content = signal('');
  protected readonly sending = signal(false);

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    try {
      this.typeOptions.set(await this.codeService.getCodeList(FEEDBACK_TYPE_PARENT_CODE));
    } catch {
      this.typeOptions.set([]);
    }
  }

  protected optionLabel(opt: SyCodeOption): string {
    return opt.codeName || opt.nameVi || opt.codeNo;
  }

  protected async submit(): Promise<void> {
    const type = (this.feedbackType() ?? '').trim();
    const title = this.title().trim();
    const content = this.content().trim();
    if (!type) {
      this.message.error(this.i18n.t('alert.message.sys.notice.feedback.typeRequired', 'Vui lòng chọn Loại góp ý/ khiếu nại'));
      return;
    }
    if (!title) {
      this.message.error(this.i18n.t('alert.message.sys.notice.feedback.titleRequired', 'Vui lòng nhập Tiêu đề góp ý/ khiếu nại'));
      return;
    }
    if (!content) {
      this.message.error(this.i18n.t('alert.message.sys.notice.feedback.contentRequired', 'Vui lòng nhập Chi tiết góp ý/ Khiếu nại'));
      return;
    }
    this.sending.set(true);
    try {
      const res = await this.service.add({ feedbackType: type, title, content });
      if (res.success) {
        this.message.success(this.i18n.t(res.messageKey ?? '', 'Bạn đã gửi góp ý/khiếu nại thành công'));
        this.feedbackType.set(null);
        this.title.set('');
        this.content.set('');
      } else {
        this.showFail(res);
      }
    } catch (e) {
      const body = (e as { error?: FeedbackComplaintResponse })?.error;
      this.showFail(body && typeof body === 'object' ? body : { success: false });
    } finally {
      this.sending.set(false);
    }
  }

  private showFail(res: FeedbackComplaintResponse): void {
    const fallback = 'Bạn đã gửi góp ý/khiếu nại thất bại';
    const key = res.messageKey === 'alert.message.add_fail' ? 'alert.message.sys.notice.feedback.send_fail' : res.messageKey;
    const text = key ? this.i18n.t(key, fallback) : this.i18n.t('alert.message.sys.notice.feedback.send_fail', fallback);
    this.message.error(res.message ? `${text}: ${res.message}` : text);
  }
}
