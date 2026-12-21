import { formatDate } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import * as XLSX from 'xlsx';

import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../../core/config/table-pagination.config';
import { I18nService } from '../../../i18n/i18n.service';
import { quickFilterRows } from '../../../shared/ess-list-utils';
import { BirthListRow, BirthListService } from './birth-list.service';

const MONTHS = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];

/**
 * Danh sách sinh nhật (/ess/empinfo/viewBrithList) - trang "Xem thêm" của tab Sinh nhật ở trang chủ:
 * chọn Tháng (mặc định tháng hiện tại) + Mã NV/Họ tên, lọc nhanh, xuất Excel.
 * Phạm vi dữ liệu giống tab Sinh nhật (phòng ban mình quản lý / phụ trách chấm công).
 */
@Component({
  selector: 'app-birth-list',
  standalone: true,
  imports: [FormsModule, NzButtonModule, NzCardModule, NzIconModule, NzInputModule, NzSelectModule, NzTableModule],
  templateUrl: './birth-list.component.html',
  styleUrl: './birth-list.component.scss',
})
export class BirthListComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;
  protected readonly months = MONTHS;

  private readonly service = inject(BirthListService);
  private readonly message = inject(NzMessageService);
  protected readonly i18n = inject(I18nService);

  protected readonly month = signal<string>(MONTHS[new Date().getMonth()]);
  protected readonly keyword = signal('');
  protected readonly quickFilter = signal('');
  protected readonly loading = signal(false);
  protected readonly rows = signal<BirthListRow[]>([]);
  protected readonly filteredRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    await this.search();
  }

  async search(): Promise<void> {
    this.loading.set(true);
    try {
      this.rows.set(
        await this.service.getList({ month: this.month() || undefined, keyword: this.keyword().trim() || undefined }),
      );
    } catch {
      this.message.error(this.i18n.t('common.loadFail', 'Tải dữ liệu thất bại!'));
    } finally {
      this.loading.set(false);
    }
  }

  protected reset(): void {
    this.month.set(MONTHS[new Date().getMonth()]);
    this.keyword.set('');
    this.quickFilter.set('');
    void this.search();
  }

  protected exportExcel(): void {
    const t = (k: string, f: string) => this.i18n.t(k, f);
    const header = [
      'No',
      t('inct.salesman.empNo', 'Mã nhân viên'),
      t('alert.pa.pasalarycanshu.xingming', 'Họ tên'),
      t('hr.viewPersonalInfo.title.DEPTNAME', 'Phòng ban'),
      t('hr.viewPersonalInfo.title.POST_GRADE_NAME', 'Chức vụ'),
      'Email',
      t('hrm.empinfo.DOB', 'Sinh nhật'),
    ];
    const data = this.filteredRows().map((r, i) => [
      i + 1,
      r.empId ?? '',
      r.localName ?? '',
      r.deptName ?? '',
      r.postGradeName ?? '',
      r.email ?? '',
      r.birth ?? '',
    ]);
    const ws = XLSX.utils.aoa_to_sheet([header, ...data]);
    ws['!cols'] = [6, 14, 26, 32, 20, 30, 14].map((wch) => ({ wch }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
    XLSX.writeFile(wb, `BirthList_${formatDate(new Date(), 'yyyyMMddHHmmss', 'en-US')}.xlsx`);
  }
}
