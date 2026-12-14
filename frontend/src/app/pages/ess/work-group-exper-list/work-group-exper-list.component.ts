import { CommonModule, formatDate } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';

import { TABLE_PAGE_SIZE_OPTIONS } from '../../../core/config/table-pagination.config';
import { I18nService } from '../../../i18n/i18n.service';
import { quickFilterRows, sortByDate, sortByNumber, sortByText } from '../../../shared/ess-list-utils';
import { SyCodeOption, WorkGroupExperListService, WorkGroupRow } from './work-group-exper-list.service';

/**
 * Lịch sử nhóm ca của bản thân - port từ ess/workgroup/viewWorkGroupExperList.jsp (Hanwha_HAE):
 * lọc theo Ca (SY_CODE 400223) + khoảng thời gian, tự tải khi mở trang (giống controller cũ
 * truy vấn ngay ở view), 50 dòng/trang, ô lọc nhanh, cột NO / Ngày bắt đầu / Ca / Nguyên nhân.
 */
@Component({
  selector: 'app-work-group-exper-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NzButtonModule,
    NzCardModule,
    NzDatePickerModule,
    NzFormModule,
    NzIconModule,
    NzInputModule,
    NzSelectModule,
    NzTableModule,
  ],
  templateUrl: './work-group-exper-list.component.html',
  styleUrl: './work-group-exper-list.component.scss',
})
export class WorkGroupExperListComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;

  private readonly service = inject(WorkGroupExperListService);
  private readonly message = inject(NzMessageService);
  protected readonly i18n = inject(I18nService);

  protected readonly loading = signal(false);
  protected readonly rows = signal<WorkGroupRow[]>([]);
  protected readonly shiftOptions = signal<SyCodeOption[]>([]);
  protected readonly quickFilter = signal('');
  protected readonly filteredRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));

  protected readonly shiftNo = signal<string | null>(null);
  protected readonly fromDate = signal<Date | null>(null);
  protected readonly toDate = signal<Date | null>(null);

  protected readonly sortSeq = sortByNumber<WorkGroupRow>('seq');
  protected readonly sortStartDate = sortByDate<WorkGroupRow>('startDate');
  protected readonly sortShift = sortByText<WorkGroupRow>('shiftName');
  protected readonly sortRemark = sortByText<WorkGroupRow>('remark');

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    this.loadShiftOptions();
    await this.search();
  }

  shiftLabel(opt: SyCodeOption): string {
    return opt.codeName || opt.description || opt.codeNo;
  }

  async search(): Promise<void> {
    this.loading.set(true);
    try {
      const list = await this.service.getMyList(this.shiftNo() ?? undefined, this.toApiDate(this.fromDate()), this.toApiDate(this.toDate()));
      this.rows.set((list ?? []).map((r, i) => ({ ...r, seq: i + 1 })));
    } catch {
      this.rows.set([]);
      this.message.error(this.i18n.t('hem.alert.empinfo.not_find_relevant_data', 'Không tìm thấy dữ liệu liên quan!'));
    } finally {
      this.loading.set(false);
    }
  }

  private async loadShiftOptions(): Promise<void> {
    try {
      this.shiftOptions.set(await this.service.getShiftOptions());
    } catch {
      this.shiftOptions.set([]);
    }
  }

  private toApiDate(value: Date | null): string | undefined {
    return value ? formatDate(value, 'yyyy-MM-dd', 'en-US') : undefined;
  }
}
