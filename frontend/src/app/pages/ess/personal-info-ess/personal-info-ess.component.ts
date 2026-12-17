import { CommonModule } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTabsModule } from 'ng-zorro-antd/tabs';

import { I18nService } from '../../../i18n/i18n.service';
import { TabService } from '../../../shell/tab.service';
import {
  PersonalInfoEssService,
  PieDetail,
  PieEmployeeSearchResult,
  PieMenuTab,
  PieMode,
} from './personal-info-ess.service';
import { InfoRecordModalComponent } from '../../hrm/empinfo/info-search/info-record-modal.component';
import { InfoRecordKind } from '../../hrm/empinfo/info-search/info-record.config';
import { EmpSearchInputComponent } from '../../../shared/emp-search-input/emp-search-input.component';

/** MENU_NO các tab của bản cũ (SY_MENU con của 2539) - dùng khi DB không trả menu. */
const FALLBACK_TABS: { menuNo: string; key: string; fallback: string }[] = [
  { menuNo: '2540', key: 'pie.tab.2540', fallback: 'Thông tin cơ bản' },
  { menuNo: '14013949', key: 'pie.tab.14013949', fallback: 'Quyết định/Hợp đồng/Kinh nghiệm' },
  { menuNo: '14014294', key: 'pie.tab.14014294', fallback: 'Học vấn/Bằng cấp/Ngoại ngữ/Đào tạo' },
  { menuNo: '14014295', key: 'pie.tab.14014295', fallback: 'Khen thưởng/Kỷ luật' },
  { menuNo: '14014296', key: 'pie.tab.14014296', fallback: 'Đánh giá' },
  { menuNo: '14014297', key: 'pie.tab.14014297', fallback: 'Sự việc đặc biệt' },
  { menuNo: '14014298', key: 'pie.tab.14014298', fallback: 'Giấy tờ' },
];

const EMPTY_DETAIL: PieDetail = {
  personInfo: null,
  menuList: [],
  emergencyList: [],
  addressList: [],
  familyList: [],
  startPointList: [],
  contractList: [],
  experienceList: [],
  educationList: [],
  qualificationList: [],
  languageList: [],
  trainList: [],
  rewardList: [],
  punishmentList: [],
  evsList: [],
  specialMatterList: [],
  passportList: [],
};

/**
 * Hồ sơ tổng hợp (/ess/viewDept/viewPersonalInfoEss) - port ess/viewDept/viewPersonalInfoEss.jsp
 * (viewDeptPerCtroller#getPersonalInfo) dự án cũ, bố cục HAE:
 * - Ô "Mã NV/Họ tên" + kính lúp tìm nhân viên (thay popup viewEmpInfoListTanchu) + dòng tiêu đề tóm tắt.
 * - Khung "Thông tin cơ bản nhân viên" có ảnh 170x226.
 * - Các tab lấy từ SY_MENU (con của 2539) theo công ty, mỗi tab gồm các bảng như JSP cũ.
 * Nút "Cập nhật" (chỉ HR) của bản cũ trỏ tới trang sửa JSP chưa port nên không đưa vào.
 *
 * Dùng chung cho /hrm/empinfo/viewPersonalInfo (route data { mode: 'hrm' }) - port hrm/empinfo/viewPersonalInfo.jsp
 * (EmpInfoCtroller#getPersonalInfo): JSP HRM gần như trùng JSP ESS, chỉ khác:
 * - Nút "Thẻ nhân sự" (mở /hrm/empinfo/viewHAECardInfoList?PERSON_ID=..&seach_KEY=<mã NV>).
 * - Khung cơ bản: nhãn "Chức danh" (ess.infoApply.title.dutyName), thêm hàng Work Shift / Work As, bỏ "Thời gian
 *   kinh nghiệm". JSP cũ in ${WORK_SHIF_NAME} (sai chính tả, SQL trả WORK_SHIFT_NAME nên luôn trống) - bản này
 *   hiển thị đúng WORK_SHIFT_NAME.
 * - Thông tin cá nhân: Tuổi "x Tuổi y Tháng", nhãn "Địa chỉ tạm trú" cho ORIGIN, bỏ EagLem/EagLem ID, thêm Mã số thuế.
 * - Quyết định: thêm cột "ID mã chi phí"; Đào tạo: thêm Người/Ngày cập nhật;
 *   Đánh giá: Nửa năm đầu / Nửa năm sau / Năng lực / Thành tích thay cho 12 tháng.
 * - Sửa hồ sơ (chỉ HR - canEdit do backend trả về): Thông tin cơ bản / cá nhân có nút "Sửa", các bảng còn lại bấm vào
 *   dòng; tất cả dùng chung modal app-info-record-modal (thay các trang "Cập nhật" JSP cũ). Riêng Đánh giá không sửa
 *   vì là số liệu tổng hợp từ quy trình đánh giá.
 */
@Component({
  selector: 'app-personal-info-ess',
  standalone: true,
  imports: [
    EmpSearchInputComponent,
    CommonModule,
    FormsModule,
    InfoRecordModalComponent,
    NzButtonModule,
    NzCheckboxModule,
    NzIconModule,
    NzInputModule,
    NzModalModule,
    NzSpinModule,
    NzTableModule,
    NzTabsModule,
  ],
  templateUrl: './personal-info-ess.component.html',
  styleUrl: './personal-info-ess.component.scss',
})
export class PersonalInfoEssComponent implements OnInit {
  private readonly service = inject(PersonalInfoEssService);
  private readonly message = inject(NzMessageService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly tabService = inject(TabService);
  protected readonly i18n = inject(I18nService);

  /** ess (mặc định) hoặc hrm - khai báo qua data của route trong app.routes.ts. */
  protected readonly mode: PieMode = this.route.snapshot.data['mode'] === 'hrm' ? 'hrm' : 'ess';
  protected readonly isHrm = this.mode === 'hrm';

  protected readonly keyword = signal('');
  protected readonly loading = signal(false);
  protected readonly detail = signal<PieDetail>(EMPTY_DETAIL);
  protected readonly selectedTab = signal(0);

  /** Popup chọn nhân viên khi tìm ra nhiều kết quả. */
  protected readonly searchVisible = signal(false);
  protected readonly searchLoading = signal(false);
  protected readonly searchResults = signal<PieEmployeeSearchResult[]>([]);

  private readonly recordModal = viewChild(InfoRecordModalComponent);

  /** Được sửa hồ sơ: trang HRM + người đăng nhập là HR. */
  protected readonly canEdit = computed(() => this.isHrm && !!this.detail().canEdit);

  protected readonly info = computed(() => this.detail().personInfo ?? null);

  /** Tab hiển thị: theo SY_MENU (đã dịch theo ngôn ngữ), không có thì dùng danh sách mặc định. */
  protected readonly tabs = computed<PieMenuTab[]>(() => {
    const menus = this.detail().menuList ?? [];
    if (menus.length) return menus;
    return FALLBACK_TABS.map((t) => ({ menuNo: t.menuNo, menuName: this.i18n.t(t.key, t.fallback) }));
  });

  /** Dòng tiêu đề giống hàm jzTitle() của JSP: Họ tên / Mã NV / Chức danh / Mã chi phí / Trạng thái. */
  protected readonly titleLine = computed(() => {
    const p = this.info();
    if (!p) return '';
    return [p.localName, p.empId, p.postGradeName, p.costCenterName, p.empOfficeName]
      .filter((v) => !!v && String(v).trim() !== '')
      .join(' / ');
  });

  protected readonly evsMonths = Array.from({ length: 12 }, (_, i) => i + 1);

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    // Mở từ màn khác kèm ?PERSON_ID=... (bản cũ: navTabNum('/hrm/empinfo/viewPersonalInfo?PERSON_ID=...')).
    const queryPersonId = this.route.snapshot.queryParamMap.get('PERSON_ID');
    await this.loadDetail(queryPersonId || null);
    // Tab được tái sử dụng (TabRouteReuseStrategy): đổi PERSON_ID trên URL thì nạp lại.
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const pid = params.get('PERSON_ID');
      if (pid && pid !== this.info()?.personId) void this.loadDetail(pid);
    });
  }

  /** Nạp toàn bộ dữ liệu; personId null = nhân viên đang đăng nhập (giống bản cũ). */
  protected async loadDetail(personId: string | null): Promise<void> {
    this.loading.set(true);
    try {
      const res = await this.service.getDetail(personId, this.mode);
      this.detail.set({ ...EMPTY_DETAIL, ...(res ?? {}) });
      if (!res?.personInfo) {
        this.message.warning(this.i18n.t('common.noData', 'Không có dữ liệu'));
      }
    } catch {
      this.message.error(this.i18n.t('common.loadFail', 'Tải dữ liệu thất bại'));
    } finally {
      this.loading.set(false);
    }
  }

  /** Nút "Tra cứu": tải lại hồ sơ đang xem. */
  protected reload(): void {
    void this.loadDetail(this.info()?.personId ?? null);
  }

  /** Nút "Sửa" (recordNo = personId) hoặc bấm 1 dòng bảng: mở modal sửa phần tương ứng. */
  protected editRow(kind: InfoRecordKind, recordNo: string | undefined): void {
    if (!this.canEdit() || !recordNo) return;
    void this.recordModal()?.openEdit(recordNo, kind);
  }

  /** Enter / kính lúp: tìm nhân viên theo mã hoặc tên; 1 kết quả thì mở luôn, nhiều thì hiện popup chọn. */
  protected async searchEmployee(): Promise<void> {
    const kw = this.keyword().trim();
    if (!kw) {
      await this.loadDetail(null);
      return;
    }
    this.searchLoading.set(true);
    try {
      const list = (await this.service.searchEmployees(kw)) ?? [];
      if (list.length === 1 && list[0].personId) {
        await this.loadDetail(list[0].personId);
        return;
      }
      if (!list.length) {
        this.message.warning(this.i18n.t('common.noData', 'Không có dữ liệu'));
        return;
      }
      this.searchResults.set(list);
      this.searchVisible.set(true);
    } catch {
      this.message.error(this.i18n.t('common.loadFail', 'Tải dữ liệu thất bại'));
    } finally {
      this.searchLoading.set(false);
    }
  }

  protected async pickEmployee(row: PieEmployeeSearchResult): Promise<void> {
    this.searchVisible.set(false);
    if (row.personId) {
      await this.loadDetail(row.personId);
    }
  }

  /** HRM - nút "Thẻ nhân sự": mở tab thẻ nhân sự của nhân viên đang xem (giống navTabNum bản cũ). */
  protected openPersonnelCard(): void {
    const p = this.info();
    if (!p?.personId) {
      this.message.warning(this.i18n.t('common.noData', 'Không có dữ liệu'));
      return;
    }
    const query = `PERSON_ID=${encodeURIComponent(p.personId)}&seach_KEY=${encodeURIComponent(p.empId ?? '')}`;
    this.tabService.openTab(
      `/hrm/empinfo/viewHAECardInfoList?${query}`,
      this.i18n.t('hrm.empinfo.personnel_card', 'Thẻ nhân sự'),
      'route',
    );
  }

  protected hasTab(menuNo: string): boolean {
    return this.tabs().some((t) => t.menuNo === menuNo);
  }

  protected evsValue(row: Record<string, string | undefined>, month: number): string {
    return row['evsMonth' + month] ?? '';
  }

  protected photoUrl(path?: string): string {
    const p = (path ?? '').trim();
    if (!p) return '/resources/photo/default.jpg';
    if (/^(https?:)?\/\//i.test(p) || p.startsWith('data:') || p.startsWith('/')) return p;
    return '/' + p;
  }
}
