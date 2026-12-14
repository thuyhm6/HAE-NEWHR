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
import { ArPersonalSelfDetailRow, ArPersonalSelfListService, ArPersonalSelfSumRow } from './ar-personal-self-list.service';

interface SumColumn {
  /** thuộc tính trong ArPersonalSelfSumRow */
  field: string;
  key: string;
  fallback: string;
  /** mã loại chấm công để mở chi tiết; không có = cột Tổng */
  itemNo?: string;
}

/** Thứ tự cột giữ nguyên JSP cũ */
const SUM_COLUMNS: SumColumn[] = [
  { field: 'heji', key: 'ess.viewpersonalpainfo.heji', fallback: 'Tổng' },
  { field: 'nianjia', key: 'ar.viewArNavigationPage.NIANJIA.b', fallback: 'Nghỉ phép năm', itemNo: '141456' },
  { field: 'shijia', key: 'ess.viewpersonalpainfo.shijia', fallback: 'Nghỉ việc riêng', itemNo: '141454' },
  { field: 'yibanbingjia', key: 'ess.viewArPersonalList.YIBANBINGJIA.b', fallback: 'Nghỉ ốm thường', itemNo: '141464' },
  { field: 'haizibingjia', key: 'ess.viewArPersonalList.HAIZIBINGJIA.b', fallback: 'Con ốm', itemNo: '90000286' },
  { field: 'changqibingjia', key: 'ess.viewArPersonalList.CHANGQIBINGJIA.b', fallback: 'Nghỉ ốm dài ngày', itemNo: '90000287' },
  { field: 'gerenhunjia', key: 'ess.viewArPersonalList.GERENHUNJIA.b', fallback: 'Bản thân kết hôn', itemNo: '90000289' },
  { field: 'haizihunjia', key: 'ess.viewArPersonalList.HAIZIHUNJIA.b', fallback: 'Con kết hôn', itemNo: '90000290' },
  { field: 'gongshangjia', key: 'ar.menu.title.gongshangjia', fallback: 'Nghỉ do TNLĐ', itemNo: '90000288' },
  { field: 'youxinsangjia', key: 'ess.viewArPersonalList.YOUXINSANGJIA.b', fallback: 'Nghỉ hiếu có lương', itemNo: '90000291' },
  { field: 'chanjia', key: 'ar.menu.title.chanjia', fallback: 'Nghỉ thai sản', itemNo: '141461' },
  { field: 'peichanjia', key: 'ar.menu.title.peichanjia', fallback: 'Nghỉ thai sản cho nam', itemNo: '90000292' },
  { field: 'burujia', key: 'ar.menu.title.purujia', fallback: 'Nghỉ cho con bú', itemNo: '90000293' },
  { field: 'chanqianjianchajia', key: 'ar.arForDeptCountInfoList.CHANQIANJIANCHAJIA.b', fallback: 'Nghỉ khám thai định kỳ', itemNo: '141460' },
  { field: 'chuchai', key: 'ar.menu.title.chuchai', fallback: 'Công tác', itemNo: '90000294' },
  { field: 'chidao', key: 'ar.monthwork.title.Lateness', fallback: 'Đến muộn', itemNo: '141441' },
  { field: 'zaotui', key: 'ess.infoApply.leave_early', fallback: 'Về sớm', itemNo: '141442' },
  { field: 'kuanggong', key: 'ar.monthwork.title.kuanggong', fallback: 'Nghỉ không phép', itemNo: '141443' },
];

/**
 * Tình hình chấm công cá nhân - port ess/viewDept/viewArPersonalSelfList.jsp (viewDeptPerCtroller#viewArPersonalSelfList):
 * lọc Ngày bắt đầu (mặc định đầu tháng) ~ Ngày kết thúc (mặc định hôm nay), tự tra cứu khi mở;
 * bảng 1 dòng của chính NV với 18 cột cố định (Tổng + từng loại nghỉ quy về ngày; đi muộn/về sớm quy về giờ);
 * bấm số để xem chi tiết (viewArPersonalSingleList) trong modal; Xuất Excel .xlsx ở client.
 */
@Component({
  selector: 'app-ar-personal-self-list',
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
  templateUrl: './ar-personal-self-list.component.html',
  styleUrl: './ar-personal-self-list.component.scss',
})
export class ArPersonalSelfListComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly columns = SUM_COLUMNS;

  private readonly service = inject(ArPersonalSelfListService);
  private readonly message = inject(NzMessageService);
  protected readonly i18n = inject(I18nService);

  protected readonly startDate = signal<Date | null>(firstDayOfMonth());
  protected readonly endDate = signal<Date | null>(new Date());
  protected readonly loading = signal(false);
  protected readonly rows = signal<ArPersonalSelfSumRow[]>([]);

  protected readonly detailVisible = signal(false);
  protected readonly detailTitle = signal('');
  protected readonly detailLoading = signal(false);
  protected readonly detailRows = signal<ArPersonalSelfDetailRow[]>([]);

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    await this.search();
  }

  value(row: ArPersonalSelfSumRow, col: SumColumn): string {
    return oracleNumber(row[col.field]) || '0';
  }

  async search(): Promise<void> {
    this.loading.set(true);
    try {
      this.rows.set((await this.service.getSummary(toDdMmYyyy(this.startDate()), toDdMmYyyy(this.endDate()))) ?? []);
    } catch {
      this.rows.set([]);
      this.message.error(this.i18n.t('ess.message.NOT_FOUND_DATA', 'Không tìm thấy dữ liệu'));
    } finally {
      this.loading.set(false);
    }
  }

  /** changeURL (JSP): mở viewArPersonalSingleList theo loại chấm công */
  async openDetail(col: SumColumn): Promise<void> {
    if (!col.itemNo) return;
    this.detailTitle.set(this.i18n.t(col.key, col.fallback));
    this.detailRows.set([]);
    this.detailVisible.set(true);
    this.detailLoading.set(true);
    try {
      this.detailRows.set(
        (await this.service.getDetail(col.itemNo, toDdMmYyyy(this.startDate()), toDdMmYyyy(this.endDate()))) ?? [],
      );
    } catch {
      this.message.error(this.i18n.t('ess.message.NOT_FOUND_DATA', 'Không tìm thấy dữ liệu'));
    } finally {
      this.detailLoading.set(false);
    }
  }

  exportExcel(): void {
    const header = SUM_COLUMNS.map((c) => this.i18n.t(c.key, c.fallback));
    const data = this.rows().map((r) => SUM_COLUMNS.map((c) => Number(this.value(r, c)) || 0));
    const ws = XLSX.utils.aoa_to_sheet([header, ...data]);
    ws['!cols'] = header.map(() => ({ wch: 16 }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'AR');
    XLSX.writeFile(wb, `ArPersonalSelf_${toDdMmYyyy(new Date())?.replace(/\//g, '')}.xlsx`);
  }
}
