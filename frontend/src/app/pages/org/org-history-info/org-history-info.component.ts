import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzTreeNodeOptions } from 'ng-zorro-antd/core/tree';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzRadioModule } from 'ng-zorro-antd/radio';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTabsModule } from 'ng-zorro-antd/tabs';

import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../../core/config/table-pagination.config';
import { I18nService } from '../../../i18n/i18n.service';
import { OrgChangeProcessService, OrgDeptInfo, OrgEmpInfo } from '../org-change-process.service';
import { OrgDeptTreePanelComponent } from '../org-dept-tree-panel/org-dept-tree-panel.component';
import { exportRowsToXlsx } from '../org-table-export.util';
import { QuickFilterComponent } from '../../../shared/quick-filter/quick-filter.component';
import { quickFilterRows } from '../../../shared/ess-list-utils';

/**
 * Tổ chức lịch sử (/org/orgManage/viewHistoryOrgInfo) - port viewHistoryOrgInfo.jsp + viewHistoryOrgTreeInfo.jsp
 * + viewHistoryOrgPanel.jsp + viewHistoryDetailInfoList.jsp dự án cũ:
 * - Chọn ngày (mặc định hôm nay) -> PKG_RESUME_PROCESS.GET_HISTORY_RESUME_NO lấy phiên bản có hiệu lực.
 * - Cây ORG_INFO của phiên bản (getDeptTreeForResume) + radio Phòng ban hiện tại (SON_FLAG=1) / Gồm phòng ban
 *   dưới (SON_FLAG=0); đổi radio hoặc bấm cây thì nạp lại tab đang mở.
 * - 3 tab: Thông tin phòng ban / Nhân viên / Danh sách phòng ban (tab cuối luôn toàn bộ phiên bản như bản cũ).
 * Excel xuất phía client thay /disc/autoExcel (SQL_SEQMEAN=35/36).
 */
@Component({
  selector: 'app-org-history-info',
  standalone: true,
  imports: [
    QuickFilterComponent,
    CommonModule,
    FormsModule,
    NzButtonModule,
    NzDatePickerModule,
    NzIconModule,
    NzRadioModule,
    NzTableModule,
    NzTabsModule,
    OrgDeptTreePanelComponent,
  ],
  templateUrl: './org-history-info.component.html',
  styleUrl: './org-history-info.component.scss',
})
export class OrgHistoryInfoComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;

  private readonly service = inject(OrgChangeProcessService);
  private readonly message = inject(NzMessageService);
  protected readonly i18n = inject(I18nService);

  protected readonly resumeDate = signal<Date | null>(new Date());
  protected readonly resumeNo = signal<string | null>(null);
  protected readonly treeNodes = signal<NzTreeNodeOptions[]>([]);
  protected readonly loadingTree = signal(false);
  protected readonly deptNo = signal<string | null>(null);
  /** '1' = Phòng ban hiện tại, '0' = Gồm phòng ban dưới. */
  protected readonly sonFlag = signal<'1' | '0'>('1');
  protected readonly tabIndex = signal(0);

  protected readonly deptInfos = signal<OrgDeptInfo[]>([]);
  protected readonly employees = signal<OrgEmpInfo[]>([]);

  /** Lọc nhanh trên dữ liệu đã tải. */
  protected readonly quickFilter = signal('');
  protected readonly filteredEmployees = computed(() => quickFilterRows(this.employees(), this.quickFilter()));
  protected readonly deptList = signal<OrgDeptInfo[]>([]);
  protected readonly filteredDeptList = computed(() => quickFilterRows(this.deptList(), this.quickFilter()));
  protected readonly loadingDetail = signal(false);
  private requestId = 0;

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    await this.loadResume();
  }

  /** Bản cũ: đổi ngày thì submit form -> lấy lại phiên bản và dựng lại cây. */
  protected async onDateChange(date: Date | null): Promise<void> {
    this.resumeDate.set(date ?? new Date());
    await this.loadResume();
  }

  private async loadResume(): Promise<void> {
    this.loadingTree.set(true);
    this.deptNo.set(null);
    try {
      const res = await this.service.getHistoryResumeNo(this.formatDate(this.resumeDate()));
      this.resumeNo.set(res?.resumeNo || null);
      const no = this.resumeNo();
      this.treeNodes.set(no ? this.service.buildDeptTree((await this.service.getHistoryTree(no)) ?? []) : []);
    } catch {
      this.resumeNo.set(null);
      this.treeNodes.set([]);
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.loadingTree.set(false);
    }
    await this.loadTab();
  }

  protected async onDeptClick(deptNo: string): Promise<void> {
    this.deptNo.set(deptNo);
    await this.loadTab();
  }

  protected async onSonFlagChange(flag: '1' | '0'): Promise<void> {
    this.sonFlag.set(flag);
    await this.loadTab();
  }

  protected async onTabChange(index: number): Promise<void> {
    this.tabIndex.set(index);
    await this.loadTab();
  }

  private async loadTab(): Promise<void> {
    const no = this.resumeNo();
    const id = ++this.requestId;
    if (!no) {
      this.deptInfos.set([]);
      this.employees.set([]);
      this.deptList.set([]);
      return;
    }
    this.loadingDetail.set(true);
    try {
      const index = this.tabIndex();
      if (index === 0) {
        const list = await this.service.getHistoryDeptInfo(no, this.deptNo(), this.sonFlag());
        if (id === this.requestId) this.deptInfos.set(list ?? []);
      } else if (index === 1) {
        const list = await this.service.getHistoryEmployees(no, this.deptNo(), this.sonFlag());
        if (id === this.requestId) this.employees.set(list ?? []);
      } else {
        const list = await this.service.getHistoryDeptList(no);
        if (id === this.requestId) this.deptList.set(list ?? []);
      }
    } catch {
      if (id === this.requestId) this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      if (id === this.requestId) this.loadingDetail.set(false);
    }
  }

  protected managerText(d: OrgDeptInfo): string {
    return `${d.localName ?? ''}/${d.empId ?? ''}/${d.postGradeName ?? ''}`;
  }

  protected exportEmployees(): void {
    const t = (k: string, f: string) => this.i18n.t(k, f);
    exportRowsToXlsx(
      'nhan_vien_to_chuc_lich_su.xlsx',
      'NhanVien',
      [
        [
          'No.',
          t('org.title.dept', 'Phòng ban'),
          t('org.title.LOCAL_NAME', 'Họ tên'),
          t('org.title.EMPID', 'Mã nhân viên'),
          t('ess.trans.title.postGradeName', 'Chức vụ'),
          t('hrm.empinfo.MAIN_BUSINESS_NAME', 'Công việc'),
          t('org.title.EMP_OFFICE_NAME', 'Trạng thái'),
        ],
      ],
      this.employees().map((e, i) => [
        i + 1,
        e.deptName,
        e.localName,
        e.empId,
        e.postGradeName,
        e.mainBusinessName,
        e.empOfficeName,
      ]),
    );
  }

  protected exportDeptList(): void {
    const t = (k: string, f: string) => this.i18n.t(k, f);
    exportRowsToXlsx(
      'danh_sach_phong_ban_lich_su.xlsx',
      'PhongBan',
      [
        [
          'No.',
          t('org.title.DEPT_ID', 'ID phòng ban'),
          t('org.title.dept', 'Phòng ban'),
          t('org.title.DEPT_TYPE', 'Loại tổ chức'),
          t('org.title.WORD_AREA_NAME', 'Nơi làm việc'),
          t('org.title.MINISTER', 'Trưởng phòng'),
        ],
      ],
      this.deptList().map((d, i) => [i + 1, d.deptNo, d.deptName, d.deptTypeName, d.workAreaName, d.localName]),
    );
  }

  private formatDate(d: Date | null): string {
    const v = d ?? new Date();
    return `${String(v.getDate()).padStart(2, '0')}/${String(v.getMonth() + 1).padStart(2, '0')}/${v.getFullYear()}`;
  }
}
