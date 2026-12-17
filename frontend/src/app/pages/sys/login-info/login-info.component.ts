import { CommonModule, formatDate } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzDescriptionsModule } from 'ng-zorro-antd/descriptions';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTagModule } from 'ng-zorro-antd/tag';
import * as XLSX from 'xlsx';

import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../../core/config/table-pagination.config';
import { I18nService } from '../../../i18n/i18n.service';
import { EmpSearchInputComponent } from '../../../shared/emp-search-input/emp-search-input.component';
import { ActionType, LoginInfoRow, LoginInfoService, SessionStatus, UserActionRow } from './login-info.service';

/** Tổng hợp thao tác theo từng giao diện trong 1 phiên. */
interface PageSummary {
  pageUrl: string;
  pageName: string;
  count: number;
  first: string;
  last: string;
  changes: number;
  errors: number;
}

const ALL_PAGES = '__ALL__';

/**
 * Quản lý thông tin đăng nhập - port lại sys/rightsManagement/viewLoginInfo.jsp dự án Hanwha_HAE cũ
 * (tra cứu Mã NV/Họ tên, Ngày bắt đầu - kết thúc; cột Mã NV, Họ tên, Phòng ban, Pháp nhân, IP, Thời gian đăng nhập).
 * Bổ sung: trạng thái/thời lượng phiên, lọc IP + trạng thái, và bấm 1 phiên -> modal các thao tác của nhân viên
 * trên từng giao diện (nhật ký SY_USER_ACTION_LOG do UserActionLogInterceptor ghi).
 */
@Component({
  selector: 'app-login-info',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    EmpSearchInputComponent,
    NzButtonModule,
    NzCardModule,
    NzCheckboxModule,
    NzDatePickerModule,
    NzDescriptionsModule,
    NzIconModule,
    NzInputModule,
    NzModalModule,
    NzSelectModule,
    NzSpinModule,
    NzTableModule,
    NzTagModule,
  ],
  templateUrl: './login-info.component.html',
  styleUrl: './login-info.component.scss',
})
export class LoginInfoComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;
  protected readonly allPages = ALL_PAGES;

  private readonly service = inject(LoginInfoService);
  private readonly message = inject(NzMessageService);
  protected readonly i18n = inject(I18nService);

  // ===================== Tra cứu =====================
  protected readonly empKey = signal('');
  protected readonly fromDate = signal<Date | null>(this.daysAgo(6));
  protected readonly toDate = signal<Date | null>(new Date());
  protected readonly ip = signal('');
  protected readonly status = signal<string | null>(null);
  protected readonly quickFilter = signal('');

  protected readonly rows = signal<LoginInfoRow[]>([]);
  protected readonly loading = signal(false);
  protected readonly pageIndex = signal(1);
  protected readonly pageSize = signal(TABLE_DEFAULT_PAGE_SIZE);

  protected readonly filteredRows = computed(() => {
    const q = this.quickFilter().trim().toLowerCase();
    if (!q) return this.rows();
    return this.rows().filter((r) =>
      [r.empId, r.empName, r.deptName, r.cpnyName, r.ip, r.loginDate, r.logoutDate, r.userAgent]
        .some((v) => (v ?? '').toLowerCase().includes(q)),
    );
  });
  protected readonly onlineCount = computed(() => this.rows().filter((r) => r.sessionStatus === 'ONLINE').length);

  protected readonly statusOptions: { value: SessionStatus; key: string; fallback: string }[] = [
    { value: 'ONLINE', key: 'lgi.status.ONLINE', fallback: 'Đang hoạt động' },
    { value: 'EXPIRED', key: 'lgi.status.EXPIRED', fallback: 'Hết hạn (không đăng xuất)' },
    { value: 'ENDED', key: 'lgi.status.ENDED', fallback: 'Đã kết thúc' },
    { value: 'LEGACY', key: 'lgi.status.LEGACY', fallback: 'Hệ thống cũ' },
  ];

  protected readonly actionTypeOptions: { value: ActionType; key: string; fallback: string }[] = [
    { value: 'OPEN', key: 'lgi.action.OPEN', fallback: 'Mở giao diện' },
    { value: 'VIEW', key: 'lgi.action.VIEW', fallback: 'Xem / tra cứu' },
    { value: 'SAVE', key: 'lgi.action.SAVE', fallback: 'Thêm / sửa / xử lý' },
    { value: 'DELETE', key: 'lgi.action.DELETE', fallback: 'Xóa' },
    { value: 'IMPORT', key: 'lgi.action.IMPORT', fallback: 'Import / tải lên' },
    { value: 'EXPORT', key: 'lgi.action.EXPORT', fallback: 'Xuất file / in' },
    { value: 'OTHER', key: 'lgi.action.OTHER', fallback: 'Khác' },
  ];

  // ===================== Modal thao tác =====================
  protected readonly detailVisible = signal(false);
  protected readonly detailLoading = signal(false);
  protected readonly session = signal<LoginInfoRow | null>(null);
  protected readonly actions = signal<UserActionRow[]>([]);
  protected readonly selectedPage = signal<string>(ALL_PAGES);
  protected readonly actionTypeFilter = signal<string | null>(null);
  protected readonly actionQuick = signal('');
  /** Ẩn thao tác xem/tải dữ liệu để chỉ còn mở giao diện + thao tác thay đổi dữ liệu. */
  protected readonly onlyChanges = signal(false);

  protected readonly pageSummaries = computed<PageSummary[]>(() => {
    const map = new Map<string, PageSummary>();
    for (const a of this.actions()) {
      const url = a.pageUrl || '';
      let s = map.get(url);
      if (!s) {
        s = { pageUrl: url, pageName: this.pageLabel(a), count: 0, first: a.actionDate ?? '', last: '', changes: 0, errors: 0 };
        map.set(url, s);
      }
      s.count++;
      s.last = a.actionDate ?? s.last;
      if (this.isChange(a.actionType)) s.changes++;
      if ((a.statusCode ?? 0) >= 400 || a.errorMsg) s.errors++;
    }
    return [...map.values()];
  });

  protected readonly filteredActions = computed(() => {
    const page = this.selectedPage();
    const type = this.actionTypeFilter();
    const onlyChanges = this.onlyChanges();
    const q = this.actionQuick().trim().toLowerCase();
    return this.actions().filter((a) => {
      if (page !== ALL_PAGES && (a.pageUrl || '') !== page) return false;
      if (type && a.actionType !== type) return false;
      if (onlyChanges && a.actionType !== 'OPEN' && !this.isChange(a.actionType)) return false;
      if (!q) return true;
      return [a.pageName, a.pageUrl, a.requestUri, a.queryString, a.errorMsg, a.actEmpId, a.actEmpName]
        .some((v) => (v ?? '').toLowerCase().includes(q));
    });
  });

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    await this.search();
  }

  // ===================== Tra cứu =====================

  protected async search(): Promise<void> {
    const from = this.fromDate();
    const to = this.toDate();
    // Bản cũ CheckFormLoginInfo: ngày bắt đầu không được sau ngày kết thúc.
    if (from && to && this.startOfDay(from) > this.startOfDay(to)) {
      this.message.warning(
        this.i18n.t('alert.message.ess.infoApply.startTimeNotLaterThanEndTime', 'Ngày bắt đầu không được lớn hơn ngày kết thúc'),
      );
      return;
    }
    this.loading.set(true);
    try {
      const list = await this.service.getList({
        empKey: this.empKey().trim(),
        fromDate: this.toDmy(from),
        toDate: this.toDmy(to),
        ip: this.ip().trim(),
        status: this.status() ?? undefined,
      });
      this.rows.set(list ?? []);
      this.pageIndex.set(1);
    } catch {
      this.rows.set([]);
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.loading.set(false);
    }
  }

  protected clearSearch(): void {
    this.empKey.set('');
    this.fromDate.set(this.daysAgo(6));
    this.toDate.set(new Date());
    this.ip.set('');
    this.status.set(null);
    this.quickFilter.set('');
    this.search();
  }

  protected exportExcel(): void {
    const data = this.filteredRows();
    if (!data.length) {
      this.message.warning(this.i18n.t('ess.infoApply.titel.messages200', 'Không có dữ liệu!'));
      return;
    }
    const t = (k: string, f: string) => this.i18n.t(k, f);
    const sheetRows = data.map((r, i) => ({
      [t('common.stt', 'STT')]: i + 1,
      [t('common.empId', 'Mã nhân viên')]: r.empId ?? '',
      [t('common.empName', 'Họ tên')]: r.empName ?? '',
      [t('common.deptName', 'Phòng ban')]: r.deptName ?? '',
      [t('lgi.col.cpny', 'Pháp nhân')]: r.cpnyName ?? '',
      IP: r.ip ?? '',
      [t('sys.rights.title.loginTime', 'Thời gian đăng nhập')]: r.loginDate ?? '',
      [t('lgi.col.lastAccess', 'Thao tác cuối')]: r.lastAccessDate ?? '',
      [t('lgi.col.logoutDate', 'Kết thúc phiên')]: r.logoutDate ?? '',
      [t('lgi.col.duration', 'Thời lượng (phút)')]: r.durationMinutes ?? '',
      [t('common.status', 'Trạng thái')]: this.statusLabel(r),
      [t('lgi.col.actionCount', 'Số thao tác')]: r.actionCount ?? 0,
      [t('lgi.col.browser', 'Trình duyệt')]: this.browserLabel(r.userAgent),
    }));
    this.writeXlsx(sheetRows, 'LoginInfo', `LoginInfo_${formatDate(new Date(), 'yyyyMMdd_HHmm', 'en-US')}.xlsx`);
  }

  // ===================== Thao tác trong phiên =====================

  protected async openActions(row: LoginInfoRow): Promise<void> {
    this.session.set(row);
    this.actions.set([]);
    this.selectedPage.set(ALL_PAGES);
    this.actionTypeFilter.set(null);
    this.actionQuick.set('');
    this.onlyChanges.set(false);
    this.detailVisible.set(true);
    this.detailLoading.set(true);
    try {
      const res = await this.service.getActions(row.loginNo);
      if (res?.session) this.session.set(res.session);
      this.actions.set(res?.actions ?? []);
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.detailLoading.set(false);
    }
  }

  protected closeActions(): void {
    this.detailVisible.set(false);
  }

  protected exportActions(): void {
    const data = this.filteredActions();
    const s = this.session();
    if (!data.length || !s) {
      this.message.warning(this.i18n.t('ess.infoApply.titel.messages200', 'Không có dữ liệu!'));
      return;
    }
    const t = (k: string, f: string) => this.i18n.t(k, f);
    const sheetRows = data.map((a, i) => ({
      [t('common.stt', 'STT')]: i + 1,
      [t('lgi.col.actionTime', 'Thời gian')]: a.actionDate ?? '',
      [t('lgi.col.page', 'Giao diện')]: this.pageLabel(a),
      [t('lgi.col.pageUrl', 'Đường dẫn giao diện')]: a.pageUrl ?? '',
      [t('lgi.col.actionType', 'Thao tác')]: this.actionTypeLabel(a.actionType),
      Method: a.httpMethod ?? '',
      API: a.requestUri ?? '',
      [t('lgi.col.params', 'Tham số')]: a.queryString ?? '',
      [t('lgi.col.result', 'Kết quả')]: a.statusCode ?? '',
      [t('lgi.col.durationMs', 'Thời gian xử lý (ms)')]: a.durationMs ?? '',
      [t('lgi.col.error', 'Lỗi')]: a.errorMsg ?? '',
      [t('lgi.col.actAs', 'Thực hiện với tư cách')]: this.actAsLabel(a),
    }));
    this.writeXlsx(sheetRows, 'Actions', `LoginActions_${s.empId ?? ''}_${s.loginNo}.xlsx`);
  }

  protected selectPage(url: string): void {
    this.selectedPage.set(this.selectedPage() === url ? ALL_PAGES : url);
  }

  // ===================== Hiển thị =====================

  protected statusLabel(r: LoginInfoRow): string {
    const opt = this.statusOptions.find((o) => o.value === r.sessionStatus);
    return opt ? this.i18n.t(opt.key, opt.fallback) : '';
  }

  protected statusColor(status?: SessionStatus): string {
    switch (status) {
      case 'ONLINE':
        return 'green';
      case 'EXPIRED':
        return 'orange';
      case 'ENDED':
        return 'default';
      default:
        return 'blue';
    }
  }

  protected logoutTypeLabel(type?: string): string {
    switch (type) {
      case 'LOGOUT':
        return this.i18n.t('lgi.logout.LOGOUT', 'Đăng xuất');
      case 'LOCK':
        return this.i18n.t('lgi.logout.LOCK', 'Tự khóa (không thao tác)');
      case 'TIMEOUT':
        return this.i18n.t('lgi.logout.TIMEOUT', 'Hết phiên');
      default:
        return '';
    }
  }

  protected actionTypeLabel(type?: string): string {
    const opt = this.actionTypeOptions.find((o) => o.value === type);
    return opt ? this.i18n.t(opt.key, opt.fallback) : (type ?? '');
  }

  protected actionTypeColor(type?: string): string {
    switch (type) {
      case 'OPEN':
        return 'blue';
      case 'SAVE':
        return 'green';
      case 'DELETE':
        return 'red';
      case 'IMPORT':
        return 'purple';
      case 'EXPORT':
        return 'cyan';
      default:
        return 'default';
    }
  }

  protected pageLabel(a: UserActionRow): string {
    if (a.pageName) return a.pageName;
    if (!a.pageUrl) return this.i18n.t('lgi.page.unknown', '(Không xác định)');
    if (a.pageUrl === '/dashboard' || a.pageUrl === '/') return this.i18n.t('lgi.page.dashboard', 'Trang chủ');
    return a.pageUrl;
  }

  /** "Mã NV - Họ tên" khi người thực hiện khác người đăng nhập (chức năng Đổi người dùng ESS). */
  protected actAsLabel(a: UserActionRow): string {
    const s = this.session();
    if (!a.personId || !s || a.personId === s.personId) return '';
    return [a.actEmpId, a.actEmpName].filter(Boolean).join(' - ') || a.personId;
  }

  protected isError(a: UserActionRow): boolean {
    return (a.statusCode ?? 0) >= 400 || !!a.errorMsg;
  }

  /** Rút gọn User-Agent: "Chrome 120 / Windows". */
  protected browserLabel(ua?: string): string {
    if (!ua) return '';
    const browser =
      this.match(ua, /Edg\/(\d+)/, 'Edge') ??
      this.match(ua, /OPR\/(\d+)/, 'Opera') ??
      this.match(ua, /Chrome\/(\d+)/, 'Chrome') ??
      this.match(ua, /Firefox\/(\d+)/, 'Firefox') ??
      this.match(ua, /Version\/(\d+).*Safari/, 'Safari') ??
      (/Trident|MSIE/.test(ua) ? 'IE' : 'Other');
    const os = /Windows/.test(ua)
      ? 'Windows'
      : /Android/.test(ua)
        ? 'Android'
        : /iPhone|iPad|iOS/.test(ua)
          ? 'iOS'
          : /Mac OS/.test(ua)
            ? 'macOS'
            : /Linux/.test(ua)
              ? 'Linux'
              : '';
    return os ? `${browser} / ${os}` : browser;
  }

  private match(ua: string, re: RegExp, name: string): string | null {
    const m = re.exec(ua);
    return m ? `${name} ${m[1]}` : null;
  }

  private isChange(type?: string): boolean {
    return type === 'SAVE' || type === 'DELETE' || type === 'IMPORT' || type === 'EXPORT';
  }

  // ===================== Hỗ trợ =====================

  private writeXlsx(rows: Record<string, unknown>[], sheetName: string, fileName: string): void {
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
    XLSX.writeFile(wb, fileName);
  }

  private daysAgo(n: number): Date {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return d;
  }

  private startOfDay(d: Date): number {
    return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  }

  private toDmy(d: Date | null): string | undefined {
    return d ? formatDate(d, 'dd/MM/yyyy', 'en-US') : undefined;
  }
}
