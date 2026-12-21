import { CommonModule, formatDate } from '@angular/common';
import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzTreeNodeOptions } from 'ng-zorro-antd/core/tree';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzTableModule, NzTableQueryParams } from 'ng-zorro-antd/table';

import { TABLE_PAGE_SIZE_OPTIONS } from '../../../core/config/table-pagination.config';
import { I18nService } from '../../../i18n/i18n.service';
import { ArPersonalListService } from '../../ess/ar-personal-list/ar-personal-list.service';
import { buildDeptTree } from '../../hrm/contract/contract-info.util';
import { CardRecordCompanyFilter, CardRecordCompanyRow, CardRecordCompanyService } from './card-record-company.service';
import { EmpSearchInputComponent } from '../../../shared/emp-search-input/emp-search-input.component';
import { DeptTreeSelectComponent } from '../../../shared/dept-tree-select/dept-tree-select.component';
import { QuickFilterComponent } from '../../../shared/quick-filter/quick-filter.component';
import { quickFilterRows } from '../../../shared/ess-list-utils';

function today(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function toApiDate(value: Date | null): string | undefined {
  return value ? formatDate(value, 'yyyy-MM-dd', 'en-US') : undefined;
}

/**
 * Quẹt thẻ ra/vào cổng công ty - port từ JSP WEB-INF/view/ar/attendanceMintenance/viewArCardRecordCompany.jsp
 * (ArCardRecordCtroller#viewArCardRecordCompanyList) dự án cũ.
 * Bộ lọc: Mã NV-Họ tên / Thời gian (mặc định hôm nay) / Phòng ban.
 * Thanh công cụ: Đọc dữ liệu quẹt thẻ (insertMacRecordCompanyList) / Tra cứu / Xuất Excel.
 */
@Component({
  selector: 'app-card-record-company',
  standalone: true,
  imports: [
    QuickFilterComponent,
    EmpSearchInputComponent,
    CommonModule,
    FormsModule,
    NzButtonModule,
    NzCardModule,
    NzDatePickerModule,
    NzFormModule,
    NzGridModule,
    NzIconModule,
    NzInputModule,
    NzTableModule,
    DeptTreeSelectComponent,
  ],
  templateUrl: './card-record-company.component.html',
  styleUrl: './card-record-company.component.scss',
})
export class CardRecordCompanyComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;

  private readonly service = inject(CardRecordCompanyService);
  private readonly commonService = inject(ArPersonalListService);
  private readonly message = inject(NzMessageService);
  protected readonly i18n = inject(I18nService);

  // Bộ lọc
  protected readonly keyword = signal('');
  protected readonly deptNo = signal<string | null>(null);
  protected readonly fromDate = signal<Date | null>(today());
  protected readonly toDate = signal<Date | null>(today());
  protected readonly deptTreeNodes = signal<NzTreeNodeOptions[]>([]);

  // Danh sách
  protected readonly loading = signal(false);
  protected readonly importing = signal(false);
  protected readonly rows = signal<CardRecordCompanyRow[]>([]);

  /** Lọc nhanh trên dữ liệu đã tải. */
  protected readonly quickFilter = signal('');
  protected readonly filteredRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));
  protected readonly total = signal(0);
  protected readonly pageIndex = signal(1);
  protected readonly pageSize = signal(50);
  private drawCounter = 0;

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    const depts = await this.commonService.getAuthorizedDepartments().catch(() => []);
    this.deptTreeNodes.set(buildDeptTree(depts));
    await this.loadPage();
  }

  private buildFilter(): CardRecordCompanyFilter {
    return {
      keyword: this.keyword().trim() || undefined,
      // Backend nhận danh sách phòng ban (deptNos), JSP cũ chỉ chọn 1 phòng ban (gồm cả phòng ban con)
      deptNos: this.deptNo() ?? undefined,
      fromDate: toApiDate(this.fromDate()),
      toDate: toApiDate(this.toDate()),
    };
  }

  async search(): Promise<void> {
    this.pageIndex.set(1);
    await this.loadPage();
  }

  async onQueryParamsChange(params: NzTableQueryParams): Promise<void> {
    if (params.pageIndex === this.pageIndex() && params.pageSize === this.pageSize()) {
      return;
    }
    this.pageIndex.set(params.pageIndex);
    this.pageSize.set(params.pageSize);
    await this.loadPage();
  }

  private async loadPage(): Promise<void> {
    this.loading.set(true);
    try {
      const start = (this.pageIndex() - 1) * this.pageSize();
      const res = await this.service.getPageList(this.buildFilter(), ++this.drawCounter, start, this.pageSize());
      this.rows.set(res.data ?? []);
      this.total.set(res.recordsTotal ?? 0);
    } catch {
      this.message.error(this.i18n.t('common.loadFail', 'Tải dữ liệu thất bại!'));
    } finally {
      this.loading.set(false);
    }
  }

  /** "Đọc dữ liệu quẹt thẻ" - insertMacRecordCompanyList của JSP (đọc máy quẹt thẻ cổng trong khoảng thời gian). */
  async importFromDevice(): Promise<void> {
    const from = toApiDate(this.fromDate());
    const to = toApiDate(this.toDate());
    if (!from || !to) {
      this.message.warning(this.i18n.t('acr.imp.msg.dateRequired', 'Vui lòng nhập khoảng thời gian cần đọc dữ liệu.'));
      return;
    }
    this.importing.set(true);
    try {
      const res = await this.service.importFromDevice(from, to);
      if (res.success) {
        this.message.success(res.message || this.i18n.t('pa.salary.canShu.caozuo_success', 'Thực hiện thành công!'));
        await this.search();
      } else {
        this.message.error(res.message || this.i18n.t('pa.salary.canShu.caozuo_fail', 'Thực hiện thất bại!'));
      }
    } catch {
      this.message.error(this.i18n.t('acr.imp.msg.connectError', 'Lỗi kết nối máy chủ, vui lòng thử lại.'));
    } finally {
      this.importing.set(false);
    }
  }

  /** Xuất Excel (.xlsx do backend tạo) theo bộ lọc hiện tại. */
  exportExcel(): void {
    window.open(this.service.buildExportUrl(this.buildFilter()), '_blank');
  }
}
