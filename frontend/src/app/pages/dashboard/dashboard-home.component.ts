import { CommonModule } from '@angular/common';
import { Component, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { NzEmptyModule } from 'ng-zorro-antd/empty';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzTableModule } from 'ng-zorro-antd/table';

import { AuthService } from '../../auth/auth.service';
import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../core/config/table-pagination.config';
import { I18nService } from '../../i18n/i18n.service';
import { ApplyDetailModalComponent } from '../../shared/apply-detail-modal/apply-detail-modal.component';
import { AffirmContext } from '../../shared/apply-detail-modal/apply-detail-modal.service';
import { ShellNavigationService } from '../../shell/shell-navigation.service';
import {
  DashboardAffirm,
  DashboardHomeResponse,
  DashboardHomeService,
  DashboardMeeting,
  DashboardNotice,
  DashboardRoleGroup,
} from './dashboard-home.service';

/** Link nhanh khối "Chấm công" (index_Record) - url là SY_MENU.MENU_URL cũ, mở tab qua shell. */
interface QuickLink {
  url: string;
  key: string;
  fallback: string;
}

/** 1 dòng khối "Tình hình chấm công" (index_news) - đã quy đổi sẵn cho mọi nhóm quyền. */
interface AttendanceStatusItem {
  date: string;
  label: string;
  url: string;
}

type AffirmTab = 'notAffirm' | 'approval' | 'noticeed';

const ROLE_GROUPS: DashboardRoleGroup[] = ['MyHome', 'Administrator', 'Coordinator', 'Management'];
/** Bản cũ chỉ hiển thị 13 thông báo (c:forEach begin=0 end=12) và 6 dòng tình hình chấm công (i.count lt 7). */
const MAX_NOTICE = 13;
const MAX_ATT_STATUS = 6;
const MAX_TITLE_LENGTH = 60;

const CHECK_ERROR_TITLE = { key: 'ess.infoApply.check_error_attendance', fallback: 'Xác nhận chấm công' };

/**
 * Trang chủ ESS sau đăng nhập - port từ login/main_partner.jsp (dự án cũ, được home_partner.jsp
 * include). Bố cục giữ nguyên: hàng trên = banner (thay index_bg_sm.jpg bằng BannerPC.png) + khối
 * tab Thông báo / Sinh nhật / HUB; hàng dưới = Chấm công (link nhanh) | tab TT phê duyệt / Chưa
 * duyệt / Thông báo | Tình hình chấm công. Dữ liệu lấy từ DashboardHomeController (port
 * LoginCtroller#loginHomePartner). Chi tiết đơn dùng lại ApplyDetailModalComponent, mở tab dùng
 * ShellNavigationService (tra MIGRATED_ROUTES như menu sidebar).
 */
@Component({
  selector: 'app-dashboard-home',
  standalone: true,
  imports: [CommonModule, NzEmptyModule, NzModalModule, NzSpinModule, NzTableModule, ApplyDetailModalComponent],
  templateUrl: './dashboard-home.component.html',
  styleUrl: './dashboard-home.component.scss',
})
export class DashboardHomeComponent implements OnInit {
  private readonly homeService = inject(DashboardHomeService);
  private readonly authService = inject(AuthService);
  private readonly shellNavigation = inject(ShellNavigationService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly message = inject(NzMessageService);
  protected readonly i18n = inject(I18nService);

  @ViewChild('otModal') otModal!: ApplyDetailModalComponent;
  @ViewChild('leaveModal') leaveModal!: ApplyDetailModalComponent;
  @ViewChild('attendanceExModal') attendanceExModal!: ApplyDetailModalComponent;

  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;
  protected readonly bannerUrl = '/assets/images/BannerPC.png';

  protected readonly user = this.authService.currentUser;
  protected readonly loading = signal(false);
  protected readonly data = signal<DashboardHomeResponse | null>(null);
  protected readonly roleGroup = signal<DashboardRoleGroup>('MyHome');

  /** Tab khối phải hàng trên: 0 = Thông báo, 1 = Sinh nhật. */
  protected readonly topTab = signal<0 | 1>(0);
  /** Tab khối giữa hàng dưới. */
  protected readonly affirmTab = signal<AffirmTab>('notAffirm');

  /** Seq các dòng SY_AFFIRM_EMAIL vừa mở trong phiên - hiển thị như đã đọc (changeColor_ess0601 cũ). */
  private readonly readSeqs = signal<Set<string>>(new Set());

  protected readonly noticeVisible = signal(false);
  protected readonly noticeLoading = signal(false);
  protected readonly notice = signal<DashboardNotice | null>(null);

  protected readonly isMyHome = computed(() => this.roleGroup() === 'MyHome' || this.roleGroup() === 'Administrator');
  protected readonly isCoordinator = computed(() => this.roleGroup() === 'Coordinator');

  protected readonly noticeList = computed(() => (this.data()?.noticeList ?? []).slice(0, MAX_NOTICE));
  protected readonly birthdayList = computed(() => this.data()?.birthdayList ?? []);
  protected readonly notAffirmList = computed(() => this.data()?.notAffirmList ?? []);
  protected readonly approvalList = computed(() => this.data()?.approvalList ?? []);
  protected readonly noticeedList = computed(() => this.data()?.noticeedList ?? []);
  protected readonly meetingList = computed(() => this.data()?.meetingList ?? []);
  protected readonly noticeTabCount = computed(() => this.noticeedList().length + this.meetingList().length);

  /** HUB - bản cũ hiện khi LoginUser.specialParam ne 'general'; dự án mới tương đương quyền HRM (sysType 0). */
  protected readonly showHub = computed(() => !!this.user()?.hasSysTypeZeroMenus);

  /** Link nhanh khối "Chấm công" theo nhóm quyền (giống c:if trong main_partner.jsp). */
  protected readonly quickLinks = computed<QuickLink[]>(() => {
    if (this.isMyHome()) {
      return [
        { url: '/ess/infoApplyAttendance/viewSSTApplyAttendance', key: 'ess.infoApply.attendance_applicated', fallback: 'Xin nghỉ phép' },
        { url: '/ess/infoApply/viewSSTOtApplyInfo', key: 'ess.infoApply.title.overtimeApply', fallback: 'Xin tăng ca' },
        { url: '/ess/infoApplyAttendance/viewAttendancePersonalInfoList', key: 'ar.viewArVacationMonthExcel.KAOQINCHAKAN.b', fallback: 'Tra cứu chấm công' },
        { url: '/ess/infoApply/viewPersonOtApplyInfoList', key: 'ar.viewEmpInfoListTanchu.JIABANCHAXUN.b', fallback: 'Tra cứu tăng ca' },
      ];
    }
    if (this.isCoordinator()) {
      const attBatch = { key: 'ess.viewApplyAttenanceBatchInfoList.ApplyAttenanceBatch.b', fallback: 'Xin nghỉ phép' };
      const otBatch = { key: 'ess.viewPiciOtAffirmLBatchList.ApplyOTBatch.b', fallback: 'Xin tăng ca' };
      if (this.user()?.cpnyId === 'HTSV') {
        return [
          { url: '/ess/infoApplyAttendance/viewApplyAttenanceBatchInfoList?deleteYN=Y', ...attBatch },
          { url: '/ess/infoApply/viewPiciOtAffirmLBatchList?deleteYN=Y', ...otBatch },
        ];
      }
      if (this.user()?.cpnyId === 'HAE') {
        return [
          { url: '/ess/infoApplyAttendance/viewApplyAttBatchByAnyApproverList?deleteYN=Y', ...attBatch },
          { url: '/ess/infoApply/viewApplyOtLBatchByAnyApproverList?deleteYN=Y', ...otBatch },
        ];
      }
    }
    return [];
  });

  /** Link "xem thêm" (dấu chấm cam) ở tiêu đề khối "Tình hình chấm công". */
  protected readonly attStatusMoreUrl = computed<string | null>(() => {
    if (this.isMyHome()) return '/ess/infoApply/viewAbnormalApplyByAnyApprover';
    if (this.isCoordinator()) return '/ess/infoApplyAttendance/viewAttendanceExForBatchInfoList';
    return null;
  });

  /** Dòng khối "Tình hình chấm công" - quy đổi 3 nhánh MyHome / Coordinator / Management của bản cũ. */
  protected readonly attStatusItems = computed<AttendanceStatusItem[]>(() => {
    const d = this.data();
    if (!d) return [];
    const exList = (d.attendanceExList ?? []).slice(0, MAX_ATT_STATUS);
    const enc = encodeURIComponent;
    if (this.isMyHome()) {
      return exList.map((it) => ({
        date: it.arDateStr ?? '',
        label: it.itemName ?? '',
        url: `/ess/infoApply/viewAbnormalApplyByAnyApprover?PK_NO=${enc(it.pkNo ?? '')}`,
      }));
    }
    if (this.isCoordinator()) {
      return exList.map((it) => ({
        date: it.arDateStr ?? '',
        label: `${it.itemName ?? ''}(${it.empNum ?? 0})`,
        url:
          `/ess/infoApplyAttendance/viewAttendanceExForBatchInfoList?ITEM_NO=${enc(it.itemNo ?? '')}` +
          `&seach_START_DATE=${enc(it.arDateStr ?? '')}&seach_END_DATE=${enc(it.arDateStr ?? '')}`,
      }));
    }
    // Management
    const detailUrl = (date: string, itemType: string, itemNo = '') =>
      `/ess/infoApply/viewAbnormalDetailInfo?AR_DATE_STR=${enc(date)}&ITEM_NO=${enc(itemNo)}&ITEM_TYPE=${itemType}`;
    const items: AttendanceStatusItem[] = exList.map((it) => ({
      date: it.arDateStr ?? '',
      label: `${it.itemName ?? ''}(${it.empNum ?? 0})`,
      url: detailUrl(it.arDateStr ?? '', '218197', it.itemNo),
    }));
    const att = d.attendanceManageList?.[0];
    if (att) {
      items.push({ date: att.arDateStr ?? '', label: `${att.itemName ?? ''}(${att.empNum ?? 0})`, url: detailUrl(att.arDateStr ?? '', '21') });
    }
    const ot = d.otManageList?.[0];
    if (ot) {
      items.push({ date: ot.arDateStr ?? '', label: `${ot.itemName ?? ''}(${ot.empNum ?? 0})`, url: detailUrl(ot.arDateStr ?? '', '31') });
    }
    return items;
  });

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    this.roleGroup.set(this.resolveRoleGroup());
    await this.loadHome();
  }

  /** Giống LoginCtroller cũ: defaultRoleGroupName (mặc định MyHome), reqRole=manager → Management. */
  private resolveRoleGroup(): DashboardRoleGroup {
    const qp = this.route.snapshot.queryParamMap;
    if (qp.get('reqRole') === 'manager') return 'Management';
    const role = qp.get('defaultRoleGroupName') as DashboardRoleGroup | null;
    return role && ROLE_GROUPS.includes(role) ? role : 'MyHome';
  }

  protected async loadHome(): Promise<void> {
    this.loading.set(true);
    try {
      this.data.set(await this.homeService.getHome(this.roleGroup()));
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Không tải được dữ liệu.'));
    } finally {
      this.loading.set(false);
    }
  }

  // ── Điều hướng ───────────────────────────────────────────────────────
  protected openUrl(url: string, titleKey: string, fallback: string): void {
    this.shellNavigation.openUrl(url, this.i18n.t(titleKey, fallback));
  }

  protected openQuickLink(link: QuickLink): void {
    this.openUrl(link.url, link.key, link.fallback);
  }

  protected openAttStatus(url: string): void {
    this.openUrl(url, CHECK_ERROR_TITLE.key, CHECK_ERROR_TITLE.fallback);
  }

  protected openAttStatusMore(): void {
    const url = this.attStatusMoreUrl();
    if (url) this.openAttStatus(url);
  }

  protected openNoticeMore(): void {
    const cpnyId = this.user()?.cpnyId ?? '';
    // Giữ menuNo=2505 như link "Xem thêm" của main_partner.jsp cũ -> trang chỉ xem thông báo hiệu lực.
    this.openUrl(`/sys/notice/viewNoticeInfo?cpnyId=${encodeURIComponent(cpnyId)}&menuNo=2505`, 'ess.infoApply.gonggao', 'Thông báo');
  }

  protected openBirthdayMore(): void {
    this.openUrl('/ess/empinfo/viewBrithList', 'hr.viewCondSql.title.SHENGRI', 'Sinh nhật');
  }

  protected openMeeting(row: DashboardMeeting): void {
    this.openUrl(
      `/hrm/empinfo/MeetingRoomSearch?ROOM_NO=${encodeURIComponent(row.roomNo ?? '')}`,
      'ga.meetingRoom.MEETING_WITH_EMPLOYEE',
      'Nội dung trao đổi',
    );
  }

  /** HUB - bản cũ mở /login/home.do?sysType='Hub' ở cửa sổ mới; dự án mới là /hrm-dashboard. */
  protected openHub(): void {
    const url = this.router.serializeUrl(this.router.createUrlTree(['/hrm-dashboard']));
    window.open(url, '_blank');
  }

  // ── Thông báo ────────────────────────────────────────────────────────
  protected shortTitle(title?: string): string {
    const t = title ?? '';
    return t.length > MAX_TITLE_LENGTH ? `${t.substring(0, MAX_TITLE_LENGTH)}...` : t;
  }

  protected async openNotice(item: DashboardNotice): Promise<void> {
    this.notice.set({ ...item, fileList: [] });
    this.noticeVisible.set(true);
    this.noticeLoading.set(true);
    try {
      this.notice.set(await this.homeService.getNotice(item.id));
    } catch (err: any) {
      // Dòng lấy từ HR_ACTIVITY_INFO không có trong NOTICE_INFO - giữ nội dung đã có ở danh sách.
      if (err?.status !== 404) {
        this.message.error(this.i18n.t('common.loadError', 'Không tải được dữ liệu.'));
      }
    } finally {
      this.noticeLoading.set(false);
    }
  }

  protected closeNotice(): void {
    this.noticeVisible.set(false);
  }

  /** Chỉ nhúng iframe với file cùng origin (đường dẫn tương đối) - file ngoài hiển thị dạng link. */
  protected isEmbeddable(url?: string): boolean {
    return !!url && url.startsWith('/') && !url.startsWith('//');
  }

  protected fileFrameUrl(url: string): SafeResourceUrl {
    return this.sanitizer.bypassSecurityTrustResourceUrl(`${url}#toolbar=0`);
  }

  // ── Đơn duyệt (SY_AFFIRM_EMAIL) ─────────────────────────────────────
  protected isUnread(row: DashboardAffirm): boolean {
    return String(row.readFlag ?? '') === '0' && !this.readSeqs().has(row.seq ?? '');
  }

  /** Mở chi tiết đơn theo affirmUrl (giống ApprovalEmailListComponent#openDetail). */
  protected openAffirm(row: DashboardAffirm, forApproval: boolean): void {
    if (row.seq && String(row.readFlag ?? '') === '0') {
      this.readSeqs.update((s) => new Set(s).add(row.seq!));
      this.homeService.markRead(row.seq).catch(() => undefined);
    }
    const ctx: AffirmContext | null = forApproval
      ? {
          applyNo: row.applyNo ?? '',
          applyType: row.applyType,
          applyFlag: row.applyFlag,
          affirmLevel: row.affirmLevel,
          affirmPersonId: row.affirmPersonId,
          affirmFlag: row.affirmFlag,
          fromApprovalEmail: true,
        }
      : null;
    const url = row.affirmUrl ?? '';
    if (url.includes('viewApprovaledOt')) {
      this.otModal.open(row.applyNo, row.applyType, ctx);
    } else if (url.includes('viewApprovaledLeave')) {
      this.leaveModal.open(row.applyNo, row.applyType, ctx);
    } else if (url.includes('viewAttendanceEx')) {
      this.attendanceExModal.open(row.applyNo, row.applyType, ctx);
    }
  }
}
