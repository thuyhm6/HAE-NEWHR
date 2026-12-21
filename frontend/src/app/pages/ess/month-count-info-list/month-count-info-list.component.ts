import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  ApexAxisChartSeries,
  ApexChart,
  ApexDataLabels,
  ApexLegend,
  ApexPlotOptions,
  ApexStroke,
  ApexTooltip,
  ApexXAxis,
  ApexYAxis,
  NgApexchartsModule,
} from 'ng-apexcharts';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzTreeNodeOptions } from 'ng-zorro-antd/core/tree';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTabsModule } from 'ng-zorro-antd/tabs';
import * as XLSX from 'xlsx';

import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../../core/config/table-pagination.config';
import { I18nService } from '../../../i18n/i18n.service';
import {
  AuthorizedDeptNode,
  MonthCountDeptRow,
  MonthCountEmpQuery,
  MonthCountEmpRow,
  MonthCountFilter,
  MONTH_COUNT_DEPT_URLS,
  MonthCountApiUrls,
  MonthCountInfoListService,
  MonthCountMonthRow,
  MonthCountSummary,
  MonthCountType,
  SyCodeOption,
} from './month-count-info-list.service';
import { DeptTreeSelectComponent } from '../../../shared/dept-tree-select/dept-tree-select.component';
import { QuickFilterComponent } from '../../../shared/quick-filter/quick-filter.component';
import { quickFilterRows } from '../../../shared/ess-list-utils';

/** SY_CODE cha của loại nhân viên (giống trang cũ: empInfoSer.getCodeList("13864")). */
const EMP_TYPE_PARENT_CODE = '13864';
const MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const COLOR_JOIN = '#1cc88a';
const COLOR_LEAVE = '#e74a3b';
const COLOR_HEAD = '#4e73df';

export interface MonthChartOptions {
  series: ApexAxisChartSeries;
  chart: ApexChart;
  xaxis: ApexXAxis;
  yaxis: ApexYAxis[];
  stroke: ApexStroke;
  plotOptions: ApexPlotOptions;
  dataLabels: ApexDataLabels;
  tooltip: ApexTooltip;
  legend: ApexLegend;
  colors: string[];
}

/** Module dùng trong template - export để HrCountInfoListComponent (dùng chung template) khai báo lại. */
export const MONTH_COUNT_IMPORTS = [
  CommonModule,
  FormsModule,
  NgApexchartsModule,
  NzButtonModule,
  NzCardModule,
  NzDatePickerModule,
  NzFormModule,
  NzGridModule,
  NzIconModule,
  NzModalModule,
  NzSelectModule,
  NzSpinModule,
  NzTableModule,
  NzTabsModule,
  DeptTreeSelectComponent,
  QuickFilterComponent,
];

/**
 * Thống kê nhân viên vào làm / nghỉ việc từng tháng trong năm, theo phòng ban người đăng nhập phụ trách
 * (phạm vi dữ liệu giống ManageCountInfoList). Gộp 2 trang cũ monthCountInfoList.jsp (tuyển mới) +
 * monthResignCountInfoList.jsp (nghỉ việc). Bấm vào số liệu (bảng / biểu đồ / thẻ tổng) để xem danh sách NV.
 * Bản HR toàn công ty: pages/hrm/approve/hr-count-info-list (kế thừa class này).
 */
@Component({
  selector: 'app-month-count-info-list',
  standalone: true,
  imports: MONTH_COUNT_IMPORTS,
  templateUrl: './month-count-info-list.component.html',
  styleUrl: './month-count-info-list.component.scss',
})
export class MonthCountInfoListComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;
  protected readonly months = MONTHS;

  private readonly service = inject(MonthCountInfoListService);
  /** Bộ URL API - lớp con HrCountInfoListComponent ghi đè để xem toàn công ty. */
  protected readonly apiUrls: MonthCountApiUrls = MONTH_COUNT_DEPT_URLS;
  /** Tiền tố tên file Excel. */
  protected readonly exportFilePrefix: string = 'month_join_leave';
  private readonly message = inject(NzMessageService);
  protected readonly i18n = inject(I18nService);

  // ===== Bộ lọc =====
  protected readonly yearDate = signal<Date | null>(new Date());
  protected readonly selectedDeptCodes = signal<string[]>([]);
  protected readonly selectedEmpTypes = signal<string[]>([]);
  protected readonly deptTreeNodes = signal<NzTreeNodeOptions[]>([]);
  protected readonly empTypeOptions = signal<SyCodeOption[]>([]);

  // ===== Dữ liệu tổng hợp =====
  protected readonly loading = signal(false);
  protected readonly summary = signal<MonthCountSummary | null>(null);
  /** Bộ lọc đã dùng cho lần tra cứu gần nhất - để xem chi tiết đúng dữ liệu đang hiển thị. */
  private lastFilter: MonthCountFilter | null = null;

  protected readonly monthRows = computed<MonthCountMonthRow[]>(() => this.summary()?.months ?? []);
  protected readonly deptRows = computed<MonthCountDeptRow[]>(() => this.summary()?.depts ?? []);

  /** Lọc nhanh trên dữ liệu đã tải. */
  protected readonly quickFilter = signal('');
  protected readonly filteredDeptRows = computed(() => quickFilterRows(this.deptRows(), this.quickFilter()));

  /** Nhân sự tại tháng gần nhất đã có số liệu (tháng hiện tại nếu là năm nay). */
  protected readonly latestHead = computed<{ month: number; count: number } | null>(() => {
    const rows = this.monthRows().filter((r) => r.headcount !== null && r.headcount !== undefined);
    if (!rows.length) {
      return null;
    }
    const last = rows[rows.length - 1];
    return { month: last.month, count: last.headcount ?? 0 };
  });

  /** Tỷ lệ nghỉ việc (%) = số nghỉ / nhân sự bình quân (đầu kỳ + cuối kỳ) / 2. */
  protected readonly turnoverRate = computed<string>(() => {
    const s = this.summary();
    const latest = this.latestHead();
    if (!s || !latest) {
      return '-';
    }
    const avg = (s.openingHeadcount + latest.count) / 2;
    return avg > 0 ? ((s.totalLeave / avg) * 100).toFixed(2) + '%' : '-';
  });

  /** Tổng vào/nghỉ theo tháng của bảng phòng ban (dòng tổng). */
  protected readonly deptMonthTotals = computed(() => {
    const join = new Array<number>(12).fill(0);
    const leave = new Array<number>(12).fill(0);
    this.deptRows().forEach((d) => {
      for (let i = 0; i < 12; i++) {
        join[i] += d.joinCounts[i] ?? 0;
        leave[i] += d.leaveCounts[i] ?? 0;
      }
    });
    return { join, leave };
  });

  protected readonly chartOptions = computed<MonthChartOptions>(() => this.buildChart(this.monthRows()));

  // ===== Modal danh sách nhân viên =====
  protected readonly detailVisible = signal(false);
  protected readonly detailLoading = signal(false);
  protected readonly detailTitle = signal('');
  protected readonly detailType = signal<MonthCountType>('JOIN');
  protected readonly detailRows = signal<MonthCountEmpRow[]>([]);
  protected readonly detailQuickFilter = signal('');
  protected readonly filteredDetailRows = computed(() => quickFilterRows(this.detailRows(), this.detailQuickFilter()));
  private detailSeq = 0;

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    await this.loadFilterOptions();
    await this.search();
  }

  private async loadFilterOptions(): Promise<void> {
    try {
      const [deptList, empTypeList] = await Promise.all([
        this.service.getDepartments(this.apiUrls),
        this.service.getCodeList(EMP_TYPE_PARENT_CODE),
      ]);
      this.deptTreeNodes.set(this.buildDeptTree(deptList));
      this.empTypeOptions.set(empTypeList);
    } catch {
      // Bỏ qua - danh sách bộ lọc trống không chặn việc tra cứu chính.
    }
  }

  /** Dựng cây phòng ban từ danh sách phẳng id/text/parent (giống ManageCountInfoListComponent). */
  private buildDeptTree(flatList: AuthorizedDeptNode[]): NzTreeNodeOptions[] {
    const nodeMap = new Map<string, NzTreeNodeOptions>();
    flatList.forEach((item) => nodeMap.set(item.id, { key: item.id, title: item.text, isLeaf: true }));
    const roots: NzTreeNodeOptions[] = [];
    flatList.forEach((item) => {
      const node = nodeMap.get(item.id)!;
      const parent = item.parent && item.parent !== '0' ? nodeMap.get(item.parent) : undefined;
      if (parent) {
        parent.isLeaf = false;
        parent.children = [...(parent.children ?? []), node];
      } else {
        roots.push(node);
      }
    });
    return roots;
  }

  private buildFilter(): MonthCountFilter | null {
    const date = this.yearDate();
    if (!date) {
      return null;
    }
    return {
      year: String(date.getFullYear()),
      deptNos: this.selectedDeptCodes().join(',') || undefined,
      empTypeCodes: this.selectedEmpTypes().join(',') || undefined,
    };
  }

  async search(): Promise<void> {
    const filter = this.buildFilter();
    if (!filter) {
      this.message.warning(this.i18n.t('mcil.msg.selectYear', 'Vui lòng chọn năm'));
      return;
    }
    this.loading.set(true);
    try {
      const res = await this.service.getSummary(filter, this.apiUrls);
      this.lastFilter = filter;
      this.summary.set(res);
    } catch {
      this.message.error(this.i18n.t('common.loadFail', 'Tải dữ liệu thất bại!'));
    } finally {
      this.loading.set(false);
    }
  }

  reset(): void {
    this.yearDate.set(new Date());
    this.selectedDeptCodes.set([]);
    this.selectedEmpTypes.set([]);
    void this.search();
  }

  // ===== Biểu đồ =====

  private buildChart(rows: MonthCountMonthRow[]): MonthChartOptions {
    const joinName = this.i18n.t('mcil.col.join', 'Vào làm');
    const leaveName = this.i18n.t('mcil.col.leave', 'Nghỉ việc');
    const headName = this.i18n.t('mcil.col.headcount', 'Nhân sự cuối tháng');
    const unit = this.i18n.t('mcil.unit.emp', 'NV');
    return {
      series: [
        { name: joinName, type: 'column', data: rows.map((r) => r.joinCount) },
        { name: leaveName, type: 'column', data: rows.map((r) => r.leaveCount) },
        { name: headName, type: 'line', data: rows.map((r) => r.headcount) },
      ],
      chart: {
        type: 'line',
        height: 340,
        toolbar: { show: false },
        events: {
          // Bấm vào cột/điểm trên biểu đồ -> mở danh sách nhân viên của tháng đó.
          dataPointSelection: (_e, _chart, cfg) => {
            if (!cfg || cfg.dataPointIndex < 0) {
              return;
            }
            const type: MonthCountType = cfg.seriesIndex === 0 ? 'JOIN' : cfg.seriesIndex === 1 ? 'LEAVE' : 'HEAD';
            void this.openDetail(type, cfg.dataPointIndex + 1);
          },
        },
      },
      xaxis: { categories: MONTHS.map((m) => this.monthLabel(m)) },
      yaxis: [
        { seriesName: joinName, title: { text: `${joinName} / ${leaveName}` }, min: 0, forceNiceScale: true },
        { seriesName: joinName, show: false },
        { seriesName: headName, opposite: true, title: { text: headName }, forceNiceScale: true },
      ],
      stroke: { width: [0, 0, 3], curve: 'smooth' },
      plotOptions: { bar: { columnWidth: '55%', borderRadius: 3 } },
      dataLabels: { enabled: true, enabledOnSeries: [0, 1], style: { fontSize: '11px' } },
      tooltip: { shared: true, intersect: false, y: { formatter: (v: number) => (v === null || v === undefined ? '-' : `${v} ${unit}`) } },
      legend: { position: 'top' },
      colors: [COLOR_JOIN, COLOR_LEAVE, COLOR_HEAD],
    };
  }

  protected monthLabel(month: number): string {
    return `${this.i18n.t('common.month', 'Tháng')} ${String(month).padStart(2, '0')}`;
  }

  // ===== Chi tiết danh sách nhân viên =====

  /**
   * @param month JOIN/LEAVE: 1..12 hoặc undefined = cả năm; HEAD: 0 = đầu năm, 1..12 = cuối tháng.
   */
  async openDetail(type: MonthCountType, month?: number, dept?: MonthCountDeptRow): Promise<void> {
    if (!this.lastFilter) {
      return;
    }
    const query: MonthCountEmpQuery = { ...this.lastFilter, type, month, deptNo: dept?.deptNo };
    this.detailType.set(type);
    this.detailTitle.set(this.buildDetailTitle(type, this.lastFilter.year, month, dept?.deptName));
    this.detailRows.set([]);
    this.detailQuickFilter.set('');
    this.detailVisible.set(true);
    this.detailLoading.set(true);
    const seq = ++this.detailSeq;
    try {
      const rows = await this.service.getEmpList(query, this.apiUrls);
      if (seq === this.detailSeq) {
        this.detailRows.set(rows ?? []);
      }
    } catch {
      if (seq === this.detailSeq) {
        this.message.error(this.i18n.t('common.loadFail', 'Tải dữ liệu thất bại!'));
      }
    } finally {
      if (seq === this.detailSeq) {
        this.detailLoading.set(false);
      }
    }
  }

  closeDetail(): void {
    this.detailVisible.set(false);
  }

  private buildDetailTitle(type: MonthCountType, year: string, month?: number, deptName?: string): string {
    let title: string;
    if (type === 'HEAD') {
      title =
        month === 0
          ? `${this.i18n.t('mcil.detail.opening', 'Nhân sự đầu năm')} ${year}`
          : `${this.i18n.t('mcil.col.headcount', 'Nhân sự cuối tháng')} ${String(month).padStart(2, '0')}/${year}`;
    } else {
      const label =
        type === 'JOIN'
          ? this.i18n.t('mcil.detail.join', 'Nhân viên vào làm')
          : this.i18n.t('mcil.detail.leave', 'Nhân viên nghỉ việc');
      const period = month ? `${String(month).padStart(2, '0')}/${year}` : `${this.i18n.t('common.year', 'Năm')} ${year}`;
      title = `${label} - ${period}`;
    }
    return deptName ? `${title} - ${deptName}` : title;
  }

  // ===== Xuất Excel (.xlsx) =====

  exportSummaryExcel(): void {
    const s = this.summary();
    if (!s) {
      this.message.warning(this.i18n.t('common.noData', 'Không có dữ liệu'));
      return;
    }
    const joinLabel = this.i18n.t('mcil.col.join', 'Vào làm');
    const leaveLabel = this.i18n.t('mcil.col.leave', 'Nghỉ việc');
    const totalLabel = this.i18n.t('common.total', 'Tổng');

    // Sheet 1: theo tháng
    const monthData: (string | number)[][] = [
      [
        this.i18n.t('common.month', 'Tháng'),
        joinLabel,
        leaveLabel,
        this.i18n.t('mcil.col.diff', 'Chênh lệch'),
        this.i18n.t('mcil.col.headcount', 'Nhân sự cuối tháng'),
      ],
      [this.i18n.t('mcil.detail.opening', 'Nhân sự đầu năm'), '', '', '', s.openingHeadcount],
    ];
    s.months.forEach((r) =>
      monthData.push([this.monthLabel(r.month), r.joinCount, r.leaveCount, r.joinCount - r.leaveCount, r.headcount ?? '']),
    );
    monthData.push([totalLabel, s.totalJoin, s.totalLeave, s.totalJoin - s.totalLeave, '']);

    // Sheet 2: phòng ban × tháng
    const header1: string[] = [this.i18n.t('common.deptName', 'Phòng ban'), totalLabel, ''];
    const header2: string[] = ['', joinLabel, leaveLabel];
    MONTHS.forEach((m) => {
      header1.push(this.monthLabel(m), '');
      header2.push(joinLabel, leaveLabel);
    });
    const deptData: (string | number)[][] = [header1, header2];
    s.depts.forEach((d) => {
      const row: (string | number)[] = [d.deptName, d.totalJoin, d.totalLeave];
      MONTHS.forEach((_, i) => row.push(d.joinCounts[i] ?? 0, d.leaveCounts[i] ?? 0));
      deptData.push(row);
    });
    const totals = this.deptMonthTotals();
    const totalRow: (string | number)[] = [totalLabel, s.totalJoin, s.totalLeave];
    MONTHS.forEach((_, i) => totalRow.push(totals.join[i], totals.leave[i]));
    deptData.push(totalRow);
    const deptSheet = XLSX.utils.aoa_to_sheet(deptData);
    deptSheet['!merges'] = [
      { s: { r: 0, c: 0 }, e: { r: 1, c: 0 } },
      { s: { r: 0, c: 1 }, e: { r: 0, c: 2 } },
      ...MONTHS.map((_, i) => ({ s: { r: 0, c: 3 + i * 2 }, e: { r: 0, c: 4 + i * 2 } })),
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(monthData), this.i18n.t('mcil.tab.byMonth', 'Theo tháng').slice(0, 31));
    XLSX.utils.book_append_sheet(wb, deptSheet, this.i18n.t('mcil.tab.byDept', 'Theo phòng ban').slice(0, 31));
    XLSX.writeFile(wb, `${this.exportFilePrefix}_${s.year}.xlsx`);
  }

  exportDetailExcel(): void {
    const rows = this.detailRows();
    if (!rows.length) {
      this.message.warning(this.i18n.t('common.noData', 'Không có dữ liệu'));
      return;
    }
    // Dòng tiêu đề ở đầu sheet để biết danh sách thuộc ô số liệu nào.
    const data: (string | number)[][] = [
      [this.detailTitle()],
      [],
      [
        this.i18n.t('common.stt', 'STT'),
        this.i18n.t('common.empId', 'Mã nhân viên'),
        this.i18n.t('common.empName', 'Họ tên'),
        this.i18n.t('common.deptName', 'Phòng ban'),
        this.i18n.t('common.empGroup', 'Nhóm nhân viên'),
        this.i18n.t('mci.col.postGrade', 'Chức danh'),
        this.i18n.t('common.empType', 'Loại nhân viên'),
        this.i18n.t('mci.col.gender', 'Giới tính'),
        this.i18n.t('common.dateJoined', 'Ngày vào làm'),
        this.i18n.t('mcil.col.dateLeft', 'Ngày nghỉ việc'),
        this.i18n.t('common.status', 'Trạng thái'),
      ],
    ];
    rows.forEach((r, i) =>
      data.push([
        i + 1,
        r.empId ?? '',
        r.localName ?? '',
        r.deptName ?? '',
        r.postFamilyName ?? '',
        r.postGradeName ?? '',
        r.empTypeName ?? '',
        r.sexName ?? '',
        r.dateStarted ?? '',
        r.dateLeft ?? '',
        r.empOfficeName ?? '',
      ]),
    );
    const ws = XLSX.utils.aoa_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
    XLSX.writeFile(wb, `${this.exportFilePrefix}_emp_${this.lastFilter?.year ?? ''}.xlsx`);
  }
}
