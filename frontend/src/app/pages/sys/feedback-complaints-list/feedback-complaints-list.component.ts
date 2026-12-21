import { CommonModule, formatDate } from '@angular/common';
import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzTableModule } from 'ng-zorro-antd/table';

import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../../core/config/table-pagination.config';
import { I18nService } from '../../../i18n/i18n.service';
import { AttendanceExForBatchService, SyCodeOption } from '../../ess/attendance-ex-for-batch/attendance-ex-for-batch.service';
import {
  FEEDBACK_TYPE_PARENT_CODE,
  FeedbackComplaintRow,
  FeedbackComplaintsService,
} from '../feedback-complaints/feedback-complaints.service';
import { QuickFilterComponent } from '../../../shared/quick-filter/quick-filter.component';
import { quickFilterRows } from '../../../shared/ess-list-utils';

/** Số ký tự nội dung hiển thị trên lưới (fn:substring(item.CONTENT, 0, 60) bản cũ). */
const CONTENT_PREVIEW_LENGTH = 60;

/**
 * Danh sách Góp ý / Khiếu nại - port lại từ sys/notice/viewFeedbackComplaintsList.jsp
 * (+ dialog viewFeedbackDetail.jsp) dự án Hanwha_HAE cũ.
 * - Tra cứu: tiêu đề, loại (SY_CODE 14014426), ngày gửi từ / đến.
 * - Bấm vào dòng mở modal chi tiết (thay dialog viewFeedbackDetail).
 * Dùng lại FeedbackComplaintsService (trang gửi góp ý) và danh mục mã AttendanceExForBatchService.getCodeList.
 */
@Component({
  selector: 'app-feedback-complaints-list',
  standalone: true,
  imports: [
    QuickFilterComponent,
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
    NzSpinModule,
    NzTableModule,
  ],
  templateUrl: './feedback-complaints-list.component.html',
  styleUrl: './feedback-complaints-list.component.scss',
})
export class FeedbackComplaintsListComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;

  private readonly service = inject(FeedbackComplaintsService);
  private readonly codeService = inject(AttendanceExForBatchService);
  private readonly message = inject(NzMessageService);
  protected readonly i18n = inject(I18nService);

  protected readonly typeOptions = signal<SyCodeOption[]>([]);
  protected readonly searchTitle = signal('');
  protected readonly searchType = signal<string | null>(null);
  protected readonly searchFromDate = signal<Date | null>(null);
  protected readonly searchToDate = signal<Date | null>(null);

  protected readonly rows = signal<FeedbackComplaintRow[]>([]);

  /** Lọc nhanh trên dữ liệu đã tải. */
  protected readonly quickFilter = signal('');
  protected readonly filteredRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));
  protected readonly loading = signal(false);
  protected readonly pageIndex = signal(1);
  protected readonly pageSize = signal(TABLE_DEFAULT_PAGE_SIZE);

  protected readonly detailVisible = signal(false);
  protected readonly detailLoading = signal(false);
  protected readonly detail = signal<FeedbackComplaintRow | null>(null);

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    this.codeService
      .getCodeList(FEEDBACK_TYPE_PARENT_CODE)
      .then((list) => this.typeOptions.set(list ?? []))
      .catch(() => this.typeOptions.set([]));
    await this.search();
  }

  protected optionLabel(opt: SyCodeOption): string {
    return opt.codeName || opt.nameVi || opt.codeNo;
  }

  protected async search(): Promise<void> {
    this.loading.set(true);
    try {
      const list = await this.service.getList({
        title: this.searchTitle().trim(),
        feedbackType: this.searchType() ?? undefined,
        fromDate: this.toDmy(this.searchFromDate()),
        toDate: this.toDmy(this.searchToDate()),
      });
      this.rows.set(list ?? []);
      this.pageIndex.set(1);
    } catch {
      this.rows.set([]);
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.loading.set(false);
    }
  }

  protected clearSearch(): void {
    this.searchTitle.set('');
    this.searchType.set(null);
    this.searchFromDate.set(null);
    this.searchToDate.set(null);
    this.search();
  }

  protected preview(text?: string): string {
    if (!text) return '';
    return text.length > CONTENT_PREVIEW_LENGTH ? text.substring(0, CONTENT_PREVIEW_LENGTH) + '...' : text;
  }

  protected async openDetail(row: FeedbackComplaintRow): Promise<void> {
    this.detail.set(row);
    this.detailVisible.set(true);
    this.detailLoading.set(true);
    try {
      this.detail.set(await this.service.getDetail(row.feedbackId));
    } catch {
      // Giữ dữ liệu đã có trên lưới nếu không tải được chi tiết.
    } finally {
      this.detailLoading.set(false);
    }
  }

  private toDmy(d: Date | null): string | undefined {
    return d ? formatDate(d, 'dd/MM/yyyy', 'en-US') : undefined;
  }
}
