import { CommonModule } from '@angular/common';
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
import {
  firstDayOfMonth,
  lastDayOfMonth,
  oracleNumber,
  quickFilterRows,
  sortByDate,
  sortByNumber,
  sortByText,
  toDdMmYyyy,
} from '../../../shared/ess-list-utils';
import { EssPersonalHeadComponent } from '../../../shared/ess-personal-head/ess-personal-head.component';
import {
  AttendanceItemOption,
  AttendancePersonalInfoListService,
  AttendancePersonalRow,
} from './attendance-personal-info-list.service';

/**
 * NV tự tra cứu chấm công cá nhân - port ess/infoApplyAttendance/viewAttendancePersonalInfoList.jsp
 * (Hanwha_HAE, ApplyAttendanceCtroller#viewAttendancePersonalInfoList):
 * header thông tin cá nhân, lọc Thời gian (mặc định tháng hiện tại) + Phân loại, tự tra cứu khi mở trang,
 * bảng (phân trang 50, lọc nhanh, sắp xếp) gồm cả cột Ca và Số giờ làm đêm.
 */
@Component({
  selector: 'app-attendance-personal-info-list',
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
    EssPersonalHeadComponent,
  ],
  templateUrl: './attendance-personal-info-list.component.html',
  styleUrl: './attendance-personal-info-list.component.scss',
})
export class AttendancePersonalInfoListComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;

  private readonly service = inject(AttendancePersonalInfoListService);
  private readonly message = inject(NzMessageService);
  protected readonly i18n = inject(I18nService);

  protected readonly itemNo = signal<string | null>(null);
  protected readonly startDate = signal<Date | null>(firstDayOfMonth());
  protected readonly endDate = signal<Date | null>(lastDayOfMonth());
  protected readonly quickFilter = signal('');

  protected readonly itemOptions = signal<AttendanceItemOption[]>([]);
  protected readonly loading = signal(false);
  protected readonly rows = signal<AttendancePersonalRow[]>([]);

  /** Lọc nhanh toàn bảng (tương đương ô "Lọc nhanh" của DataTables bản cũ). */
  protected readonly filteredRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));

  protected readonly sortText = (k: keyof AttendancePersonalRow) => sortByText<AttendancePersonalRow>(k);
  protected readonly sortDate = (k: keyof AttendancePersonalRow) => sortByDate<AttendancePersonalRow>(k);
  protected readonly sortNumber = (k: keyof AttendancePersonalRow) => sortByNumber<AttendancePersonalRow>(k);

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    this.service
      .getItemOptions()
      .then((list) => this.itemOptions.set(list ?? []))
      .catch(() => this.itemOptions.set([]));
    // Bản cũ hiển thị dữ liệu ngay khi mở trang (tháng hiện tại).
    await this.search();
  }

  async search(): Promise<void> {
    this.loading.set(true);
    try {
      const list = await this.service.getList({
        startDate: this.toApiDate(this.startDate()),
        endDate: this.toApiDate(this.endDate()),
        itemNoSearch: this.itemNo() ?? undefined,
      });
      this.rows.set(list ?? []);
    } catch {
      this.rows.set([]);
      this.message.error(this.i18n.t('hem.alert.empinfo.not_find_relevant_data', 'Không tìm thấy dữ liệu!'));
    } finally {
      this.loading.set(false);
    }
  }

  /** Thời lượng + đơn vị như JSP cũ (DAY/HOUR/MINUTES/TIME). */
  protected quantityText(row: AttendancePersonalRow): string {
    if (row.workHour == null || row.workHour === '') return '';
    const unitKey: Record<string, [string, string]> = {
      DAY: ['ar.viewsummaryparameteritem.title.day', 'Ngày'],
      HOUR: ['ar.viewsummaryparameteritem.title.hour', 'Tiếng'],
      MINUTES: ['ar.viewsummaryparameteritem.title.minite', 'Phút'],
      TIME: ['ar.viewitemparameter.title.timeofunit', 'Lần'],
    };
    const u = unitKey[row.unit ?? ''];
    return u ? `${this.formatNumber(row.workHour)} ${this.i18n.t(u[0], u[1])}` : this.formatNumber(row.workHour);
  }

  protected shiftText(row: AttendancePersonalRow): string {
    if (!row.shiftName && !row.shiftTime) return '';
    return `${row.shiftName ?? ''} (${row.shiftTime ?? ''})`;
  }

  protected formatNumber(v?: string): string {
    return oracleNumber(v);
  }

  private toApiDate(value: Date | null): string | undefined {
    return toDdMmYyyy(value);
  }
}
