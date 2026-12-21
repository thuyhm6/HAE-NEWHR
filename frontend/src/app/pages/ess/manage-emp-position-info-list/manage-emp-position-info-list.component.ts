import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzTreeNodeOptions } from 'ng-zorro-antd/core/tree';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';

import { AuthService } from '../../../auth/auth.service';
import { TABLE_PAGE_SIZE_OPTIONS } from '../../../core/config/table-pagination.config';
import { I18nService } from '../../../i18n/i18n.service';
import { EmpPositionHistoryModalComponent } from '../../../shared/emp-position-history-modal/emp-position-history-modal.component';
import {
  buildDeptTreeNodes,
  downloadXlsx,
  quickFilterRows,
  sortByDate,
  sortByText,
  toYyyyMmDdSlash,
} from '../../../shared/ess-list-utils';
import {
  ManageEmpPositionFilter,
  ManageEmpPositionInfoDto,
  ManageEmpPositionInfoService,
  SyCodeOption,
} from './manage-emp-position-info-list.service';
import { EmpSearchInputComponent } from '../../../shared/emp-search-input/emp-search-input.component';
import { DeptTreeSelectComponent } from '../../../shared/dept-tree-select/dept-tree-select.component';

const EMP_TYPE_PARENT_CODE = '13864';
const EMP_OFFICE_PARENT_CODE = '15118';
const NATIONALITY_PARENT_CODE = '870';

/** Các nút Excel bản cũ (template = file mẫu templates/report/<template>.xlsx) - nút phụ chỉ hiện cho một số tài khoản giống điều kiện LoginUser.adminID của JSP. */
interface ExportButton {
  template: string;
  suffix: string;
  adminIds?: string[];
}
const EXPORT_BUTTONS: ExportButton[] = [
  { template: '143', suffix: '' },
  { template: '357', suffix: ' - Promotion Standard', adminIds: ['35450796', '11111112', '35452578', '35452465', '35452073'] },
  { template: '362', suffix: ' - Education', adminIds: ['35453590', '11111112'] },
];

/**
 * Chức vụ nhân viên (/ess/viewDept/ManageEmpPositionInfoList) - port ess/viewDept/ManageEmpPositionInfoList.jsp
 * (viewDeptPerCtroller#viewManageEmpPositionInfoList):
 * - Lọc: Phòng ban (gồm cấp dưới), Mã NV/Họ tên, Loại NV, Trạng thái, Ngày (từ~đến), Quốc tịch, Tại thời điểm.
 * - Tự tra cứu khi mở trang; bảng 24 cột, cố định 3 cột trái, lọc nhanh, sắp xếp, 50 dòng/trang.
 * - Bấm Họ tên mở popup quá trình điều động (ManageEmpPositionSinglList).
 * - Xuất Excel theo file mẫu 143 (+357/362 cho tài khoản được chỉ định), dữ liệu lấy từ select danh sách như bản cũ.
 */
@Component({
  selector: 'app-manage-emp-position-info-list',
  standalone: true,
  imports: [
    EmpSearchInputComponent,
    CommonModule,
    FormsModule,
    NzButtonModule,
    NzCardModule,
    NzDatePickerModule,
    NzFormModule,
    NzIconModule,
    NzInputModule,
    NzSelectModule,
    NzTableModule,
    DeptTreeSelectComponent,
    EmpPositionHistoryModalComponent,
  ],
  templateUrl: './manage-emp-position-info-list.component.html',
  styleUrl: './manage-emp-position-info-list.component.scss',
})
export class ManageEmpPositionInfoListComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;

  private readonly service = inject(ManageEmpPositionInfoService);
  private readonly auth = inject(AuthService);
  private readonly message = inject(NzMessageService);
  protected readonly i18n = inject(I18nService);

  protected readonly deptNo = signal<string | null>(null);
  protected readonly keyword = signal('');
  protected readonly empTypeCode = signal<string | null>(null);
  protected readonly empOffice = signal<string | null>(null);
  protected readonly dateFrom = signal<Date | null>(null);
  protected readonly dateTo = signal<Date | null>(null);
  protected readonly nationalityCode = signal<string | null>(null);
  protected readonly atTheDate = signal<Date | null>(null);
  protected readonly quickFilter = signal('');

  protected readonly deptTreeNodes = signal<NzTreeNodeOptions[]>([]);
  protected readonly empTypeOptions = signal<SyCodeOption[]>([]);
  protected readonly empOfficeOptions = signal<SyCodeOption[]>([]);
  protected readonly nationalityOptions = signal<SyCodeOption[]>([]);

  protected readonly loading = signal(false);
  /** File mẫu đang xuất (null = không xuất). */
  protected readonly exporting = signal<string | null>(null);
  protected readonly rows = signal<ManageEmpPositionInfoDto[]>([]);
  protected readonly filteredRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));

  /** PERSON_ID đang mở popup quá trình điều động. */
  protected readonly historyPersonId = signal<string | null>(null);

  private readonly adminId = signal<string>('');
  protected readonly exportButtons = computed(() =>
    EXPORT_BUTTONS.filter((b) => !b.adminIds || b.adminIds.includes(this.adminId())),
  );

  protected readonly sortText = (k: keyof ManageEmpPositionInfoDto) => sortByText<ManageEmpPositionInfoDto>(k);
  protected readonly sortDate = (k: keyof ManageEmpPositionInfoDto) => sortByDate<ManageEmpPositionInfoDto>(k);

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    void this.loadAdminId();
    await this.loadFilterOptions();
    await this.search();
  }

  private async loadAdminId(): Promise<void> {
    const user = this.auth.currentUser() ?? (await this.auth.loadCurrentUser());
    this.adminId.set(user?.personId ?? '');
  }

  private async loadFilterOptions(): Promise<void> {
    try {
      const [depts, empTypes, empOffices, nationalities] = await Promise.all([
        this.service.getAuthorizedDepartments(),
        this.service.getCodeList(EMP_TYPE_PARENT_CODE),
        this.service.getCodeList(EMP_OFFICE_PARENT_CODE),
        this.service.getCodeList(NATIONALITY_PARENT_CODE),
      ]);
      this.deptTreeNodes.set(buildDeptTreeNodes(depts) as NzTreeNodeOptions[]);
      this.empTypeOptions.set(empTypes);
      this.empOfficeOptions.set(empOffices);
      this.nationalityOptions.set(nationalities);
    } catch {
      // danh mục lọc lỗi không chặn tra cứu
    }
  }

  async search(): Promise<void> {
    this.loading.set(true);
    try {
      this.rows.set(await this.service.getList(this.buildFilter()));
    } catch {
      this.message.error(this.i18n.t('common.loadFail', 'Tải dữ liệu thất bại!'));
    } finally {
      this.loading.set(false);
    }
  }

  private buildFilter(): ManageEmpPositionFilter {
    return {
      deptNo: this.deptNo() ?? undefined,
      keyword: this.keyword().trim() || undefined,
      empTypeCode: this.empTypeCode() ?? undefined,
      empOffice: this.empOffice() ?? undefined,
      dateFromStarted: toYyyyMmDdSlash(this.dateFrom()),
      dateToStarted: toYyyyMmDdSlash(this.dateTo()),
      atTheDate: toYyyyMmDdSlash(this.atTheDate()),
      nationalityCode: this.nationalityCode() ?? undefined,
    };
  }

  /** Tải file Excel theo điều kiện lọc hiện tại; lỗi thì báo message thay vì mở trang lỗi của trình duyệt. */
  async exportExcel(btn: ExportButton): Promise<void> {
    if (this.exporting()) return;
    this.exporting.set(btn.template);
    try {
      const blob = await this.service.exportExcel(btn.template, this.buildFilter());
      downloadXlsx(blob, `ManageEmpPositionInfoList${btn.suffix.replace(/[\s-]+/g, '_')}`);
    } catch {
      this.message.error(this.i18n.t('pa.insurance.title.exportFaild', 'Kết xuất thất bại!'));
    } finally {
      this.exporting.set(null);
    }
  }

  codeLabel(opt: SyCodeOption): string {
    return opt.codeName || opt.nameVi || opt.codeNo;
  }
}
