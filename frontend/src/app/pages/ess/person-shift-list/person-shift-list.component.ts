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
import { NzTableModule } from 'ng-zorro-antd/table';

import { TABLE_PAGE_SIZE_OPTIONS } from '../../../core/config/table-pagination.config';
import { I18nService } from '../../../i18n/i18n.service';
import { firstDayOfMonth, lastDayOfMonth, quickFilterRows, sortByDate, sortByNumber, sortByText } from '../../../shared/ess-list-utils';
import { PersonShiftListService, PersonShiftRow } from './person-shift-list.service';

/**
 * Lịch ca làm của bản thân - port từ ess/workgroup/viewPersonShiftList.jsp (Hanwha_HAE):
 * khoảng thời gian mặc định tháng hiện tại, tự tải khi mở trang, 50 dòng/trang, ô lọc nhanh,
 * cột NO / Ngày / Loại ngày / Trạng thái làm việc (SHIFT_NAME) / Giờ bắt đầu / Giờ kết thúc.
 */
@Component({
  selector: 'app-person-shift-list',
  standalone: true,
  imports: [CommonModule, FormsModule, NzButtonModule, NzCardModule, NzDatePickerModule, NzFormModule, NzIconModule, NzInputModule, NzTableModule],
  templateUrl: './person-shift-list.component.html',
  styleUrl: './person-shift-list.component.scss',
})
export class PersonShiftListComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;

  private readonly service = inject(PersonShiftListService);
  private readonly message = inject(NzMessageService);
  protected readonly i18n = inject(I18nService);

  protected readonly loading = signal(false);
  protected readonly rows = signal<PersonShiftRow[]>([]);
  protected readonly quickFilter = signal('');
  protected readonly filteredRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));
  protected readonly fromDate = signal<Date | null>(firstDayOfMonth());
  protected readonly toDate = signal<Date | null>(lastDayOfMonth());

  protected readonly sortSeq = sortByNumber<PersonShiftRow>('seq');
  protected readonly sortDate = sortByDate<PersonShiftRow>('ddateStr');
  protected readonly sortDateName = sortByText<PersonShiftRow>('dateName');
  protected readonly sortShift = sortByText<PersonShiftRow>('shiftName');
  protected readonly sortStart = sortByDate<PersonShiftRow>('shiftStartTime');
  protected readonly sortEnd = sortByDate<PersonShiftRow>('shiftEndTime');

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    await this.search();
  }

  async search(): Promise<void> {
    this.loading.set(true);
    try {
      const list = await this.service.getMyList(this.toApiDate(this.fromDate()), this.toApiDate(this.toDate()));
      this.rows.set((list ?? []).map((r, i) => ({ ...r, seq: i + 1 })));
    } catch {
      this.rows.set([]);
      this.message.error(this.i18n.t('hem.alert.empinfo.not_find_relevant_data', 'Không tìm thấy dữ liệu!'));
    } finally {
      this.loading.set(false);
    }
  }

  private toApiDate(value: Date | null): string | undefined {
    return value ? formatDate(value, 'yyyy-MM-dd', 'en-US') : undefined;
  }
}
