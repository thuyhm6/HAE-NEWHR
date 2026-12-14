import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzTableModule } from 'ng-zorro-antd/table';
import * as XLSX from 'xlsx';

import { TABLE_PAGE_SIZE_OPTIONS } from '../../../core/config/table-pagination.config';
import { I18nService } from '../../../i18n/i18n.service';
import { firstDayOfMonth, oracleNumber, toDdMmYyyy } from '../../../shared/ess-list-utils';
import {
  OtApplyPersonalSelfDetailRow,
  OtApplyPersonalSelfListService,
  OtApplyPersonalSelfSumRow,
} from './ot-apply-personal-self-list.service';

interface OtColumn {
  field: keyof OtApplyPersonalSelfSumRow;
  key: string;
  fallback: string;
  /** Mã tăng ca để xem chi tiết (giống thuộc tính name trong JSP); không có = cột Tổng */
  itemNos?: string;
}

const OT_COLUMNS: OtColumn[] = [
  { field: 'otTotal', key: 'ess.viewpersonalpainfo.heji', fallback: 'Tổng' },
  { field: 'weekdayOtTotal', key: 'ar.viewitemparameter.title.pingshi', fallback: 'Ngày thường', itemNos: '90000295,90000296,90000297' },
  { field: 'saturdayOtTotal', key: 'ar.viewComanyCalendar.DAIXINJIA.b', fallback: 'Nghỉ hưởng lương', itemNos: '14015981,14016213' },
  { field: 'weekendOtTotal', key: 'ar.viewitemparameter.title.zhoumo', fallback: 'Cuối tuần', itemNos: '90000298,90000299' },
  { field: 'holidayOtTotal', key: 'ar.arForDeptCountInfoList.FADINGJIEJIARI.b', fallback: 'Ngày lễ', itemNos: '90000300,90000301' },
];

/**
 * Tình hình tăng ca cá nhân - port ess/viewDept/viewOtApplyPersonalSelfList.jsp (viewDeptPerCtroller#viewOtApplyPersonalSelfList):
 * lọc Ngày bắt đầu (đầu tháng) ~ Ngày kết thúc (hôm nay), tự tra cứu; 1 dòng: Tổng / Ngày thường / Nghỉ hưởng lương /
 * Cuối tuần / Ngày lễ (giờ); bấm số mở chi tiết (viewOtApplySingleList) trong modal; Xuất Excel .xlsx ở client.
 */
@Component({
  selector: 'app-ot-apply-personal-self-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NzButtonModule,
    NzCardModule,
    NzDatePickerModule,
    NzFormModule,
    NzIconModule,
    NzModalModule,
    NzTableModule,
  ],
  templateUrl: './ot-apply-personal-self-list.component.html',
  styleUrl: './ot-apply-personal-self-list.component.scss',
})
export class OtApplyPersonalSelfListComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly columns = OT_COLUMNS;

  private readonly service = inject(OtApplyPersonalSelfListService);
  private readonly message = inject(NzMessageService);
  protected readonly i18n = inject(I18nService);

  protected readonly startDate = signal<Date | null>(firstDayOfMonth());
  protected readonly endDate = signal<Date | null>(new Date());
  protected readonly loading = signal(false);
  protected readonly rows = signal<OtApplyPersonalSelfSumRow[]>([]);

  protected readonly detailVisible = signal(false);
  protected readonly detailTitle = signal('');
  protected readonly detailLoading = signal(false);
  protected readonly detailRows = signal<OtApplyPersonalSelfDetailRow[]>([]);

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    await this.search();
  }

  protected hourText(): string {
    return this.i18n.t('ar.viewitemparameter.title.xiaoshi', 'Tiếng');
  }

  value(row: OtApplyPersonalSelfSumRow, col: OtColumn): string {
    return oracleNumber(row[col.field]) || '0';
  }

  private range(): { from: string; to: string } | null {
    const from = toDdMmYyyy(this.startDate());
    const to = toDdMmYyyy(this.endDate());
    return from && to ? { from, to } : null;
  }

  async search(): Promise<void> {
    const r = this.range();
    if (!r) {
      this.message.warning(this.i18n.t('ess.infoApply.PLEASE_SELECT_CORRECT_TIME.Z', 'Xin chọn thời gian chính xác'));
      return;
    }
    this.loading.set(true);
    try {
      this.rows.set((await this.service.getSummary(r.from, r.to)) ?? []);
    } catch {
      this.rows.set([]);
      this.message.error(this.i18n.t('ess.message.NOT_FOUND_DATA', 'Không tìm thấy dữ liệu!'));
    } finally {
      this.loading.set(false);
    }
  }

  async openDetail(col: OtColumn): Promise<void> {
    const r = this.range();
    if (!col.itemNos || !r) return;
    this.detailTitle.set(this.i18n.t(col.key, col.fallback));
    this.detailRows.set([]);
    this.detailVisible.set(true);
    this.detailLoading.set(true);
    try {
      this.detailRows.set((await this.service.getDetail(col.itemNos, r.from, r.to)) ?? []);
    } catch {
      this.message.error(this.i18n.t('ess.message.NOT_FOUND_DATA', 'Không tìm thấy dữ liệu!'));
    } finally {
      this.detailLoading.set(false);
    }
  }

  qty(v?: string): string {
    return oracleNumber(v);
  }

  exportExcel(): void {
    const header = OT_COLUMNS.map((c) => this.i18n.t(c.key, c.fallback));
    const data = this.rows().map((r) => OT_COLUMNS.map((c) => Number(this.value(r, c)) || 0));
    const ws = XLSX.utils.aoa_to_sheet([header, ...data]);
    ws['!cols'] = header.map(() => ({ wch: 18 }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'OT');
    XLSX.writeFile(wb, `OtApplyPersonalSelf_${toDdMmYyyy(new Date())?.replace(/\//g, '')}.xlsx`);
  }
}
