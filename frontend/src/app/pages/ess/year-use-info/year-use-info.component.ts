import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';

import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../../core/config/table-pagination.config';
import { I18nService } from '../../../i18n/i18n.service';
import { oracleNumber } from '../../../shared/ess-list-utils';
import { YearUseInfoService, YearUseLeaveUsageRow, YearUseVacationRow } from './year-use-info.service';

/**
 * Thông tin phép năm cá nhân - port ess/viewDept/yearUseInfo.jsp (viewDeptPerCtroller#yearUseInfo dự án cũ):
 * chọn Năm (mặc định năm hiện tại, ±10 năm như thẻ ait:date yearPlus=10), tự tra cứu khi mở;
 * bảng "Thông tin nghỉ phép năm" (yearInfo) và "Tình trạng sử dụng phép năm" (yearUseInfo).
 */
@Component({
  selector: 'app-year-use-info',
  standalone: true,
  imports: [CommonModule, FormsModule, NzButtonModule, NzCardModule, NzFormModule, NzIconModule, NzSelectModule, NzTableModule],
  templateUrl: './year-use-info.component.html',
  styleUrl: './year-use-info.component.scss',
})
export class YearUseInfoComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;

  private readonly service = inject(YearUseInfoService);
  private readonly message = inject(NzMessageService);
  protected readonly i18n = inject(I18nService);

  private readonly currentYear = new Date().getFullYear();
  protected readonly yearOptions = Array.from({ length: 21 }, (_, i) => String(this.currentYear + 10 - i));
  protected readonly year = signal<string>(String(this.currentYear));

  protected readonly loading = signal(false);
  protected readonly vacationRows = signal<YearUseVacationRow[]>([]);
  protected readonly leaveUsageRows = signal<YearUseLeaveUsageRow[]>([]);

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    await this.search();
  }

  num(v?: string): string {
    return oracleNumber(v);
  }

  async search(): Promise<void> {
    this.loading.set(true);
    try {
      const [vac, usage] = await Promise.all([
        this.service.getVacationRows(this.year()),
        this.service.getLeaveUsage(this.year()),
      ]);
      this.vacationRows.set(vac ?? []);
      this.leaveUsageRows.set(usage ?? []);
    } catch {
      this.vacationRows.set([]);
      this.leaveUsageRows.set([]);
      this.message.error(this.i18n.t('ess.message.NOT_FOUND_DATA', 'Không tìm thấy dữ liệu!'));
    } finally {
      this.loading.set(false);
    }
  }
}
