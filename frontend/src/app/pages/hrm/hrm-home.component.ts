import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzMessageService } from 'ng-zorro-antd/message';
import {
  ApexChart,
  ApexDataLabels,
  ApexFill,
  ApexGrid,
  ApexLegend,
  ApexMarkers,
  ApexNonAxisChartSeries,
  ApexPlotOptions,
  ApexStroke,
  ApexTooltip,
  ApexXAxis,
  ApexYAxis,
  NgApexchartsModule,
} from 'ng-apexcharts';

import { AuthService } from '../../auth/auth.service';
import { I18nService } from '../../i18n/i18n.service';
import { HrmPendingCounts, NotificationService } from '../../core/services/notification.service';
import { ShellNavigationService } from '../../shell/shell-navigation.service';
import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../core/config/table-pagination.config';
import { DeptLevelLegendComponent, deptLevelColor, deptLevelLabel } from '../../shared/dept-level-legend.component';
import {
  EmpMonthlyStatsDto,
  EmpStatFlag,
  EmpStatType,
  HrmHomeAnalytics,
  HrmHomeLabelValue,
  HrmHomePerson,
  HrmHomeSummary,
  HrmWidgetsService,
} from './hrm-widgets.service';
import { QuickFilterComponent } from '../../shared/quick-filter/quick-filter.component';
import { quickFilterRows } from '../../shared/ess-list-utils';

/** Cấu hình 1 biểu đồ apexcharts - đủ mọi input dùng trong template. */
interface ChartCfg {
  series: ApexNonAxisChartSeries;
  chart: ApexChart;
  xaxis: ApexXAxis;
  yaxis: ApexYAxis;
  plotOptions: ApexPlotOptions;
  dataLabels: ApexDataLabels;
  colors: string[];
  legend: ApexLegend;
  grid: ApexGrid;
  stroke: ApexStroke;
  fill: ApexFill;
  tooltip: ApexTooltip;
  markers: ApexMarkers;
  labels: string[];
}

/** Ô KPI đầu trang. */
interface KpiTile {
  id: string;
  icon: string;
  label: string;
  value: string;
  sub: string;
  /** Hướng thay đổi so với kỳ trước (chỉ để chọn mũi tên, không tô màu trạng thái). */
  trend?: 'up' | 'down' | 'flat';
  drill?: { type: EmpStatType; flag: EmpStatFlag };
}

/** Ô phân hệ (main_hub.jsp cũ: HR Profile / Organization / Training / ...). */
interface ModuleTile {
  id: string;
  menuCode: string;
  labelKey: string;
  label: string;
  icon: string;
  enabled: (s: HrmHomeSummary) => boolean;
}

/** 1 dòng cảnh báo / việc cần xử lý / công cụ - url là SyMenu.menuUrl cũ, mở qua shell. */
interface HomeLink {
  id: string;
  labelKey: string;
  label: string;
  url: string;
  count?: number | null;
}

// Palette tham chiếu (dataviz skill - references/palette.md): slot 1 xanh, 2 cam, 3 aqua.
const C_BLUE = '#257de0';
const C_ORANGE = '#f47230';
const C_AQUA = '#00b894';
const GRID_COLOR = '#eef0f3';
const AXIS_TEXT = '#666666';

const EMP_TYPE_TOP_N = 6;

const AGE_ORDER: { code: string; key: string; label: string }[] = [
  { code: 'U25', key: 'hrmh.age.U25', label: 'Dưới 25' },
  { code: '25_29', key: 'hrmh.age.25_29', label: '25-29' },
  { code: '30_34', key: 'hrmh.age.30_34', label: '30-34' },
  { code: '35_39', key: 'hrmh.age.35_39', label: '35-39' },
  { code: '40_49', key: 'hrmh.age.40_49', label: '40-49' },
  { code: '50P', key: 'hrmh.age.50P', label: 'Từ 50' },
  { code: 'NA', key: 'hrmh.common.unknown', label: 'Chưa cập nhật' },
];

const SENIORITY_ORDER: { code: string; key: string; label: string }[] = [
  { code: 'LT1', key: 'hrmh.seniority.LT1', label: 'Dưới 1 năm' },
  { code: '1_3', key: 'hrmh.seniority.1_3', label: '1-3 năm' },
  { code: '3_5', key: 'hrmh.seniority.3_5', label: '3-5 năm' },
  { code: '5_10', key: 'hrmh.seniority.5_10', label: '5-10 năm' },
  { code: '10P', key: 'hrmh.seniority.10P', label: 'Từ 10 năm' },
];

const isSuper = (s: HrmHomeSummary) => s.superUser || s.superHrUser;

/** Port điều kiện quyền từng ô module của main_hub.jsp cũ. */
const MODULE_TILES: ModuleTile[] = [
  {
    id: 'hrh-mod-hr',
    menuCode: 'hr0000',
    labelKey: 'hrmh.module.hr',
    label: 'Hồ sơ nhân sự',
    icon: 'team',
    enabled: (s) => isSuper(s) || s.hrUser || s.recruitUser || s.informationUser,
  },
  {
    id: 'hrh-mod-org',
    menuCode: 'org0000',
    labelKey: 'hrmh.module.org',
    label: 'Tổ chức',
    icon: 'apartment',
    enabled: (s) => isSuper(s) || s.orgUser,
  },
  {
    id: 'hrh-mod-edu',
    menuCode: 'edu0000',
    labelKey: 'hrmh.module.edu',
    label: 'Đào tạo',
    icon: 'read',
    enabled: (s) => isSuper(s) || s.traUser,
  },
  {
    id: 'hrh-mod-ar',
    menuCode: 'ar0000',
    labelKey: 'hrmh.module.ar',
    label: 'Chấm công',
    icon: 'clock-circle',
    enabled: (s) => isSuper(s) || s.arUser || s.gaViewUser,
  },
  {
    id: 'hrh-mod-pa',
    menuCode: 'pa0000',
    labelKey: 'hrmh.module.pa',
    label: 'Tiền lương',
    icon: 'dollar',
    enabled: (s) => isSuper(s) || s.wageUser || s.baoXianUser,
  },
  {
    id: 'hrh-mod-evs',
    menuCode: 'evs0000',
    labelKey: 'hrmh.module.evs',
    label: 'Đánh giá',
    icon: 'trophy',
    enabled: (s) => isSuper(s) || s.evsUser,
  },
];

/**
 * Dashboard HR Management System (/hrm-dashboard) dành cho người phụ trách HR:
 * KPI nhân sự, biến động nhân sự theo tháng, cơ cấu (phòng ban / giới tính / độ tuổi / thâm niên /
 * loại nhân viên), giờ tăng ca, việc cần xử lý, cảnh báo, thống kê kỳ và truy cập nhanh
 * (ô phân hệ + công cụ - port từ login/home.jsp + main_hub.jsp dự án cũ).
 */
@Component({
  selector: 'app-hrm-home',
  standalone: true,
  imports: [
    QuickFilterComponent, CommonModule,
    FormsModule,
    NzCardModule,
    NzTableModule,
    NzSelectModule,
    NzButtonModule,
    NzIconModule,
    NzModalModule,
    NzSpinModule,
    NgApexchartsModule,
    DeptLevelLegendComponent,
  ],
  templateUrl: './hrm-home.component.html',
  styleUrl: './hrm-home.component.scss',
})
export class HrmHomeComponent implements OnInit {
  private readonly widgets = inject(HrmWidgetsService);
  private readonly notificationService = inject(NotificationService);
  private readonly shellNav = inject(ShellNavigationService);
  private readonly message = inject(NzMessageService);
  protected readonly authService = inject(AuthService);
  protected readonly i18n = inject(I18nService);

  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;
  protected readonly today = new Date();

  protected readonly summary = signal<HrmHomeSummary | null>(null);
  protected readonly analytics = signal<HrmHomeAnalytics | null>(null);
  protected readonly pending = signal<HrmPendingCounts | null>(null);
  protected readonly loading = signal(false);

  // ===== KPI =====
  protected readonly kpis = computed<KpiTile[]>(() => {
    const a = this.analytics();
    if (!a) return [];
    const k = a.kpi;
    const t = (key: string, fb: string) => this.i18n.t(key, fb);
    const headDiff = k.headcount - k.headcountMonthStart;
    const avgHead = (k.headcountYearStart + k.headcount) / 2;
    const turnover = avgHead > 0 ? (k.quitYtd / avgHead) * 100 : 0;
    const leavePct = k.headcount > 0 ? (k.onLeaveToday / k.headcount) * 100 : 0;
    const otDiffPct =
      k.otHoursLastMonth > 0 ? ((k.otHoursThisMonth - k.otHoursLastMonth) / k.otHoursLastMonth) * 100 : null;
    const otPerHead = k.headcount > 0 ? k.otHoursThisMonth / k.headcount : 0;
    return [
      {
        id: 'hrh-kpi-headcount',
        icon: 'team',
        label: t('hrmh.kpi.headcount', 'Nhân sự đang làm việc'),
        value: this.fmt(k.headcount),
        sub: `${this.signed(headDiff)} ${t('hrmh.kpi.vsMonthStart', 'so với đầu tháng')}`,
        trend: this.trendOf(headDiff),
        drill: { type: 'INCUMBENCY', flag: 'currMonth' },
      },
      {
        id: 'hrh-kpi-new',
        icon: 'user-add',
        label: t('hrmh.kpi.newThisMonth', 'Mới vào tháng này'),
        value: this.fmt(k.newThisMonth),
        sub: t('hrmh.kpi.clickToView', 'Bấm để xem danh sách'),
        drill: { type: 'NEW', flag: 'currMonth' },
      },
      {
        id: 'hrh-kpi-quit',
        icon: 'export',
        label: t('hrmh.kpi.quitThisMonth', 'Nghỉ việc tháng này'),
        value: this.fmt(k.quitThisMonth),
        sub: t('hrmh.kpi.clickToView', 'Bấm để xem danh sách'),
        drill: { type: 'QUIT', flag: 'currMonth' },
      },
      {
        id: 'hrh-kpi-turnover',
        icon: 'swap',
        label: t('hrmh.kpi.turnoverYtd', 'Tỷ lệ nghỉ việc từ đầu năm'),
        value: `${turnover.toFixed(1)}%`,
        sub: `${this.fmt(k.quitYtd)} ${t('hrmh.kpi.peopleQuitYtd', 'người nghỉ / bình quân')} ${this.fmt(Math.round(avgHead))}`,
      },
      {
        id: 'hrh-kpi-leave',
        icon: 'calendar',
        label: t('hrmh.kpi.onLeaveToday', 'Nghỉ phép hôm nay'),
        value: this.fmt(k.onLeaveToday),
        sub: `${leavePct.toFixed(1)}% ${t('hrmh.kpi.ofHeadcount', 'tổng nhân sự')}`,
      },
      {
        id: 'hrh-kpi-ot',
        icon: 'field-time',
        label: t('hrmh.kpi.otThisMonth', 'Giờ tăng ca tháng này'),
        value: this.fmt(k.otHoursThisMonth),
        sub:
          otDiffPct === null
            ? `${otPerHead.toFixed(1)} ${t('hrmh.kpi.hoursPerHead', 'giờ/người')}`
            : `${this.signed(Math.round(otDiffPct))}% ${t('hrmh.kpi.vsLastMonth', 'so với tháng trước')} · ${otPerHead.toFixed(1)} ${t('hrmh.kpi.hoursPerHead', 'giờ/người')}`,
        trend: otDiffPct === null ? undefined : this.trendOf(otDiffPct),
      },
    ];
  });

  // ===== Biểu đồ biến động nhân sự theo năm (2 biểu đồ riêng - không dùng trục kép) =====
  protected readonly currentYear = new Date().getFullYear();
  protected readonly yearOptions = Array.from({ length: 5 }, (_, i) => this.currentYear - i);
  protected readonly selectedYear = signal(this.currentYear);
  private readonly monthlyStats = signal<EmpMonthlyStatsDto[]>([]);

  private monthLabels(): string[] {
    return Array.from({ length: 12 }, (_, i) => `${this.i18n.t('hrmh.chart.monthPrefix', 'T')}${i + 1}`);
  }

  /** Tháng tương lai của năm hiện tại không vẽ (tránh đường số nhân viên rơi về 0). */
  private monthlyValues(pick: (d: EmpMonthlyStatsDto) => number): (number | null)[] {
    const values: (number | null)[] = new Array(12).fill(null);
    const now = new Date();
    for (const d of this.monthlyStats()) {
      const future = this.selectedYear() === now.getFullYear() && d.monthNum > now.getMonth() + 1;
      values[d.monthNum - 1] = future ? null : pick(d);
    }
    return values;
  }

  protected readonly headcountChart = computed<ChartCfg>(() => {
    this.monthlyStats();
    return this.baseChart({
      series: [
        {
          name: this.i18n.t('hrmh.chart.headcountEndOfMonth', 'Nhân viên cuối tháng'),
          data: this.monthlyValues((d) => d.empCount),
        },
      ],
      chart: { type: 'area', height: 260, toolbar: { show: false }, zoom: { enabled: false } },
      colors: [C_BLUE],
      stroke: { curve: 'straight', width: 2 },
      fill: { type: 'gradient', gradient: { opacityFrom: 0.25, opacityTo: 0.02 } },
      markers: { size: 4, strokeWidth: 2, strokeColors: '#fff', hover: { size: 6 } },
      xaxis: { categories: this.monthLabels(), labels: { style: { colors: AXIS_TEXT } } },
      legend: { show: false },
      tooltip: { y: { formatter: (v: number) => `${this.fmt(v)} ${this.i18n.t('hrmh.unit.people', 'người')}` } },
    });
  });

  protected readonly flowChart = computed<ChartCfg>(() => {
    this.monthlyStats();
    return this.baseChart({
      series: [
        {
          name: this.i18n.t('hrm.chart.personnel.newJoiner', 'Nhân viên mới'),
          data: this.monthlyValues((d) => d.newJoinerCount),
        },
        {
          name: this.i18n.t('hrm.chart.personnel.leaver', 'Nhân viên nghỉ việc'),
          data: this.monthlyValues((d) => d.leaverCount),
        },
      ],
      chart: { type: 'bar', height: 260, toolbar: { show: false } },
      colors: [C_AQUA, C_ORANGE],
      plotOptions: { bar: { columnWidth: '60%', borderRadius: 4, borderRadiusApplication: 'end' } },
      stroke: { show: true, width: 2, colors: ['transparent'] },
      xaxis: { categories: this.monthLabels(), labels: { style: { colors: AXIS_TEXT } } },
      legend: { show: true, position: 'top', horizontalAlign: 'left', fontSize: '12px' },
      tooltip: {
        shared: true,
        intersect: false,
        y: { formatter: (v: number) => `${this.fmt(v)} ${this.i18n.t('hrmh.unit.people', 'người')}` },
      },
    });
  });

  // ===== Cơ cấu nhân sự =====
  protected readonly deptChart = computed<ChartCfg>(() => {
    // Phòng ban cấp 1/2/3 theo thứ tự cây; số của cấp cha đã gồm cấp con nên không gộp "Khác" (sẽ cộng trùng).
    const items = this.analytics()?.deptHeadcount ?? [];
    const unknown = this.i18n.t('hrmh.common.unknown', 'Chưa cập nhật');
    const base = this.horizontalBar(
      items.map((r) => ({ label: deptLevelLabel(r.label || r.code || unknown, r.deptLevel), value: r.value ?? 0 })),
      C_BLUE,
    );
    if (!items.length) return base;
    return {
      ...base,
      plotOptions: { bar: { ...base.plotOptions.bar, distributed: true } },
      colors: items.map((r) => deptLevelColor(r.deptLevel)),
    };
  });

  protected readonly empTypeChart = computed<ChartCfg>(() => {
    const rows = this.foldOther(this.analytics()?.empTypes ?? [], EMP_TYPE_TOP_N);
    return this.horizontalBar(rows, C_BLUE);
  });

  protected readonly genderChart = computed<ChartCfg>(() => {
    // Tối đa 3 nhóm (Nam / Nữ / Chưa cập nhật) - nằm trong giới hạn 3 màu đã kiểm định all-pairs.
    const rows = this.foldOther(this.analytics()?.gender ?? [], 2);
    const total = rows.reduce((s, r) => s + r.value, 0);
    return this.baseChart({
      series: rows.map((r) => r.value),
      labels: rows.map((r) => r.label),
      chart: { type: 'donut', height: 260 },
      colors: [C_BLUE, C_ORANGE, C_AQUA],
      stroke: { width: 2, colors: ['#fff'] },
      legend: { show: true, position: 'bottom', fontSize: '12px' },
      dataLabels: { enabled: true, formatter: (v: number) => `${v.toFixed(0)}%` },
      plotOptions: {
        pie: {
          donut: {
            size: '62%',
            labels: {
              show: true,
              total: {
                show: true,
                label: this.i18n.t('hrmh.chart.total', 'Tổng'),
                formatter: () => this.fmt(total),
              },
            },
          },
        },
      },
      tooltip: { y: { formatter: (v: number) => `${this.fmt(v)} ${this.i18n.t('hrmh.unit.people', 'người')}` } },
    });
  });

  protected readonly ageChart = computed<ChartCfg>(() => {
    const data = this.analytics()?.ageGroups ?? [];
    const order = AGE_ORDER.filter((o) => o.code !== 'NA' || data.some((d) => d.code === 'NA' && d.value > 0));
    return this.columnBar(
      order.map((o) => this.i18n.t(o.key, o.label)),
      order.map((o) => data.find((d) => d.code === o.code)?.value ?? 0),
    );
  });

  protected readonly seniorityChart = computed<ChartCfg>(() => {
    const data = this.analytics()?.seniorityGroups ?? [];
    return this.columnBar(
      SENIORITY_ORDER.map((o) => this.i18n.t(o.key, o.label)),
      SENIORITY_ORDER.map((o) => data.find((d) => d.code === o.code)?.value ?? 0),
    );
  });

  protected readonly otChart = computed<ChartCfg>(() => {
    const data = this.analytics()?.otMonthly ?? [];
    return this.baseChart({
      series: [{ name: this.i18n.t('hrmh.chart.otHours', 'Giờ tăng ca'), data: data.map((d) => d.value) }],
      chart: { type: 'bar', height: 260, toolbar: { show: false } },
      colors: [C_BLUE],
      plotOptions: { bar: { columnWidth: '55%', borderRadius: 4, borderRadiusApplication: 'end' } },
      xaxis: { categories: data.map((d) => d.label ?? ''), labels: { style: { colors: AXIS_TEXT } } },
      legend: { show: false },
      tooltip: { y: { formatter: (v: number) => `${this.fmt(v)} ${this.i18n.t('hrmh.unit.hours', 'giờ')}` } },
    });
  });

  // ===== Việc cần xử lý / cảnh báo / công cụ / phân hệ =====
  protected readonly pendingLinks = computed<HomeLink[]>(() => {
    const p = this.pending();
    if (!p) return [];
    return [
      {
        id: 'hrh-pend-leave',
        labelKey: 'hrmh.pending.leave',
        label: 'Xác nhận nghỉ phép',
        url: '/ess/arConfirm/viewLeaveConfirmList',
        count: p.leave,
      },
      {
        id: 'hrh-pend-anomaly',
        labelKey: 'hrmh.pending.anomaly',
        label: 'Xác nhận bất thường chấm công',
        url: '/ess/arConfirm/viewAttendanceExConfirm',
        count: p.anomalous,
      },
      {
        id: 'hrh-pend-ot',
        labelKey: 'hrmh.pending.ot',
        label: 'Xác nhận tăng ca',
        url: '/ess/arConfirm/viewPOtApplyInfoConfirmList',
        count: p.overtime,
      },
      {
        id: 'hrh-pend-change',
        labelKey: 'hrmh.pending.personalChange',
        label: 'Duyệt thay đổi thông tin cá nhân',
        url: '/hrm/approve/viewEssApplyInfo',
        count: p.personalChange,
      },
    ];
  });

  protected readonly warnings = computed<HomeLink[]>(() => {
    const s = this.summary();
    if (!s || s.notExistsContractCnt === null) return [];
    return [
      {
        id: 'hrh-warn-expiring',
        labelKey: 'hrmh.warn.expiringContract',
        label: 'Hợp đồng sắp hết hạn',
        url: '/hrm/contractInfo/viewExpiredContract?Notice=1',
        count: s.expiringContractCnt,
      },
      {
        id: 'hrh-warn-no-contract',
        labelKey: 'hrmh.warn.noContract',
        label: 'Chưa ký hợp đồng',
        url: '/hrm/contractInfo/viewNOContractInfo',
        count: s.notExistsContractCnt,
      },
      {
        id: 'hrh-warn-regular',
        labelKey: 'hrmh.warn.becomeRegular',
        label: 'Nhắc nhở hết thử việc',
        url: '/hrm/contractInfo/viewBecomeRegularWarn',
        count: s.becomeRegularCnt,
      },
      {
        id: 'hrh-warn-photo',
        labelKey: 'hrmh.warn.photoMissing',
        label: 'Thiếu ảnh nhân viên',
        url: '/edu/traineducation/photoMissing',
        count: s.photoMissingCnt,
      },
      {
        id: 'hrh-warn-family',
        labelKey: 'hrmh.warn.family',
        label: 'Người phụ thuộc đủ 18 tuổi',
        url: '/hrm/empinfo/viewFamilyInfoList',
        count: s.familyCnt,
      },
    ];
  });

  protected readonly modules = computed(() => {
    const s = this.summary();
    return MODULE_TILES.map((m) => ({ ...m, active: !!s && m.enabled(s) }));
  });

  // ===== Bảng thống kê kỳ (năm trước / tháng trước / tháng này) =====
  protected readonly statRowLabels: Record<EmpStatType, { key: string; label: string }> = {
    TOTAL: { key: 'hrmh.stat.total', label: 'Tổng số nhân viên' },
    INCUMBENCY: { key: 'hrmh.stat.incumbency', label: 'Đang làm việc' },
    QUIT: { key: 'hrmh.stat.quit', label: 'Nghỉ việc' },
    NEW: { key: 'hrmh.stat.new', label: 'Mới vào' },
  };
  protected readonly statFlags: { flag: EmpStatFlag; key: string; label: string }[] = [
    { flag: 'lastYear', key: 'hrmh.stat.lastYear', label: 'Năm trước' },
    { flag: 'lastMonth', key: 'hrmh.stat.lastMonth', label: 'Tháng trước' },
    { flag: 'currMonth', key: 'hrmh.stat.currMonth', label: 'Tháng này' },
  ];

  // ===== Modal danh sách nhân viên =====
  protected readonly personModalVisible = signal(false);
  protected readonly personModalTitle = signal('');
  protected readonly personModalType = signal<EmpStatType>('TOTAL');
  protected readonly personList = signal<HrmHomePerson[]>([]);
  protected readonly quickFilter = signal('');
  protected readonly filteredPersonList = computed(() => quickFilterRows(this.personList(), this.quickFilter()));
  protected readonly personLoading = signal(false);

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    await this.reload();
  }

  protected async reload(): Promise<void> {
    this.loading.set(true);
    try {
      await Promise.all([
        this.loadSummary(),
        this.loadAnalytics(),
        this.loadPending(),
        this.loadMonthly(this.selectedYear()),
      ]);
    } finally {
      this.loading.set(false);
    }
  }

  async onYearChange(year: number): Promise<void> {
    this.selectedYear.set(year);
    await this.loadMonthly(year);
  }

  get exportUrl(): string {
    return `/hrm/api/empMonthlyStats/export?year=${this.selectedYear()}`;
  }

  protected onKpiClick(k: KpiTile): void {
    if (k.drill) this.openPersonList(k.drill.type, k.drill.flag);
  }

  protected openModule(tile: ModuleTile & { active: boolean }): void {
    if (!tile.active) return;
    if (!this.shellNav.openMenuByCode(tile.menuCode)) {
      this.message.warning(this.i18n.t('hrmh.msg.noMenu', 'Bạn chưa được phân quyền menu của phân hệ này'));
    }
  }

  protected openLink(link: HomeLink): void {
    this.shellNav.openUrl(link.url, this.i18n.t(link.labelKey, link.label));
  }

  protected async openPersonList(type: EmpStatType, flag: EmpStatFlag): Promise<void> {
    const row = this.statRowLabels[type];
    const col = this.statFlags.find((f) => f.flag === flag)!;
    this.personModalTitle.set(`${this.i18n.t(row.key, row.label)} - ${this.i18n.t(col.key, col.label)}`);
    this.personModalType.set(type);
    this.personList.set([]);
    this.quickFilter.set('');
    this.personModalVisible.set(true);
    this.personLoading.set(true);
    try {
      this.personList.set(await this.widgets.getPersonList(type, flag));
    } catch {
      this.message.error(this.i18n.t('hrmh.msg.loadError', 'Không tải được dữ liệu'));
    } finally {
      this.personLoading.set(false);
    }
  }

  protected closePersonModal(): void {
    this.personModalVisible.set(false);
  }

  private async loadSummary(): Promise<void> {
    try {
      this.summary.set(await this.widgets.getSummary());
    } catch {
      this.summary.set(null);
      this.message.error(this.i18n.t('hrmh.msg.loadError', 'Không tải được dữ liệu'));
    }
  }

  private async loadAnalytics(): Promise<void> {
    try {
      this.analytics.set(await this.widgets.getAnalytics());
    } catch {
      this.analytics.set(null);
    }
  }

  private async loadPending(): Promise<void> {
    try {
      this.pending.set(await this.notificationService.getHrmPendingCounts());
    } catch {
      this.pending.set(null);
    }
  }

  private async loadMonthly(year: number): Promise<void> {
    try {
      this.monthlyStats.set((await this.widgets.getEmpMonthlyStats(year)) ?? []);
    } catch {
      this.monthlyStats.set([]);
    }
  }

  // ===== Helpers =====

  private fmt(v: number): string {
    return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 }).format(v ?? 0);
  }

  private signed(v: number): string {
    return v > 0 ? `+${this.fmt(v)}` : this.fmt(v);
  }

  private trendOf(v: number): 'up' | 'down' | 'flat' {
    return v > 0 ? 'up' : v < 0 ? 'down' : 'flat';
  }

  /** Giữ topN nhóm lớn nhất, phần còn lại gộp thành "Khác" (không sinh thêm màu/thanh). */
  private foldOther(rows: HrmHomeLabelValue[], topN: number): { label: string; value: number }[] {
    const unknown = this.i18n.t('hrmh.common.unknown', 'Chưa cập nhật');
    const mapped = rows.map((r) => ({ label: r.label || unknown, value: r.value ?? 0 }));
    if (mapped.length <= topN + 1) return mapped;
    const head = mapped.slice(0, topN);
    const rest = mapped.slice(topN).reduce((s, r) => s + r.value, 0);
    return [...head, { label: this.i18n.t('hrmh.common.other', 'Khác'), value: rest }];
  }

  private horizontalBar(rows: { label: string; value: number }[], color: string): ChartCfg {
    return this.baseChart({
      series: [{ name: this.i18n.t('hrmh.unit.peopleCap', 'Số người'), data: rows.map((r) => r.value) }],
      chart: { type: 'bar', height: Math.max(180, rows.length * 30 + 40), toolbar: { show: false } },
      colors: [color],
      plotOptions: {
        bar: { horizontal: true, barHeight: '60%', borderRadius: 4, borderRadiusApplication: 'end' },
      },
      dataLabels: {
        enabled: true,
        textAnchor: 'start',
        offsetX: 4,
        style: { colors: ['#191919'], fontSize: '11px', fontWeight: 500 },
      },
      xaxis: { categories: rows.map((r) => r.label), labels: { style: { colors: AXIS_TEXT } } },
      yaxis: { labels: { maxWidth: 180, style: { colors: AXIS_TEXT } } },
      grid: { borderColor: GRID_COLOR, xaxis: { lines: { show: true } }, yaxis: { lines: { show: false } } },
      legend: { show: false },
    });
  }

  private columnBar(categories: string[], values: number[]): ChartCfg {
    return this.baseChart({
      series: [{ name: this.i18n.t('hrmh.unit.peopleCap', 'Số người'), data: values }],
      chart: { type: 'bar', height: 240, toolbar: { show: false } },
      colors: [C_BLUE],
      plotOptions: {
        bar: { columnWidth: '55%', borderRadius: 4, borderRadiusApplication: 'end', dataLabels: { position: 'top' } },
      },
      dataLabels: {
        enabled: true,
        offsetY: -18,
        style: { colors: ['#191919'], fontSize: '11px', fontWeight: 500 },
      },
      xaxis: { categories, labels: { style: { colors: AXIS_TEXT } } },
      legend: { show: false },
    });
  }

  /** Giá trị mặc định chung: lưới mờ, không số trên mọi điểm, trục số nguyên. */
  private baseChart(partial: Partial<ChartCfg> & Pick<ChartCfg, 'series' | 'chart'>): ChartCfg {
    return {
      xaxis: {},
      yaxis: {
        labels: {
          style: { colors: AXIS_TEXT },
          formatter: (v: number) => (Number.isInteger(v) ? this.fmt(v) : ''),
        },
      },
      plotOptions: {},
      dataLabels: { enabled: false },
      colors: [C_BLUE],
      legend: { show: false },
      grid: { borderColor: GRID_COLOR, strokeDashArray: 3 },
      stroke: { width: 0 },
      fill: { opacity: 1 },
      tooltip: {},
      markers: { size: 0 },
      labels: [],
      ...partial,
      chart: { fontFamily: 'inherit', ...partial.chart },
    };
  }
}
