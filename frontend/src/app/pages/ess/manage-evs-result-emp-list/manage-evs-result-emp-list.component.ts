import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal, computed } from '@angular/core';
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

import { TABLE_PAGE_SIZE_OPTIONS } from '../../../core/config/table-pagination.config';
import { I18nService } from '../../../i18n/i18n.service';
import { DeptPersonInfoModalComponent } from '../../../shared/dept-person-info-modal/dept-person-info-modal.component';
import { buildDeptTreeNodes, buildSqlMasterExportUrl, sortByText, quickFilterRows } from '../../../shared/ess-list-utils';
import {
  ManageEvsResultEmpDto,
  ManageEvsResultEmpFilter,
  ManageEvsResultEmpListService,
  SyCodeOption,
} from './manage-evs-result-emp-list.service';
import { EmpSearchInputComponent } from '../../../shared/emp-search-input/emp-search-input.component';
import { DeptTreeSelectComponent } from '../../../shared/dept-tree-select/dept-tree-select.component';
import { QuickFilterComponent } from '../../../shared/quick-filter/quick-filter.component';

/** Trạng thái làm việc (SY_CODE 15118), lần đầu mở mặc định "Đang làm việc" (15119) như JSP cũ. */
const EMP_OFFICE_PARENT_CODE = '15118';
const EMP_OFFICE_ACTIVE_CODE = '15119';

/**
 * Kết quả đánh giá nhân viên phòng ban (/ess/viewDept/viewManageEvsResultEmpList) - port
 * ess/viewDept/viewManageEvsResultEmpList.jsp (viewDeptPerCtroller#viewManageEvsResultEmpList):
 * lọc Phòng ban / Mã NV-Họ tên / Năm (mặc định năm hiện tại) / Trạng thái (mặc định Đang làm việc),
 * tự tra cứu khi mở trang; bấm Mã NV mở popup thông tin nhân sự (viewDeptPersonalInfo);
 * Excel qua SQL Master 335 (tiếng Hàn: 333) như bản cũ.
 */
@Component({
  selector: 'app-manage-evs-result-emp-list',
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
    NzIconModule,
    NzInputModule,
    NzSelectModule,
    NzTableModule,
    DeptTreeSelectComponent,
    DeptPersonInfoModalComponent,
  ],
  templateUrl: './manage-evs-result-emp-list.component.html',
  styleUrl: './manage-evs-result-emp-list.component.scss',
})
export class ManageEvsResultEmpListComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;

  private readonly service = inject(ManageEvsResultEmpListService);
  private readonly message = inject(NzMessageService);
  protected readonly i18n = inject(I18nService);

  protected readonly loading = signal(false);
  protected readonly list = signal<ManageEvsResultEmpDto[]>([]);

  /** Lọc nhanh trên dữ liệu đã tải. */
  protected readonly quickFilter = signal('');
  protected readonly filteredList = computed(() => quickFilterRows(this.list(), this.quickFilter()));

  protected readonly keyword = signal('');
  protected readonly deptNo = signal<string | null>(null);
  protected readonly year = signal<Date | null>(new Date());
  protected readonly empOffice = signal<string | null>(EMP_OFFICE_ACTIVE_CODE);

  protected readonly deptTreeNodes = signal<NzTreeNodeOptions[]>([]);
  protected readonly empOfficeOptions = signal<SyCodeOption[]>([]);

  /** Popup thông tin nhân sự (bấm Mã NV). */
  protected readonly detailEmpId = signal<string | null>(null);
  protected readonly detailLocalName = signal<string | undefined>(undefined);

  protected readonly sortText = (k: keyof ManageEvsResultEmpDto) => sortByText<ManageEvsResultEmpDto>(k);

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    await this.loadFilterOptions();
    await this.search();
  }

  private async loadFilterOptions(): Promise<void> {
    try {
      const [deptList, empOfficeList] = await Promise.all([
        this.service.getAuthorizedDepartments(),
        this.service.getCodeList(EMP_OFFICE_PARENT_CODE),
      ]);
      this.deptTreeNodes.set(buildDeptTreeNodes(deptList) as NzTreeNodeOptions[]);
      this.empOfficeOptions.set(empOfficeList);
    } catch {
      // danh mục lọc lỗi không chặn tra cứu
    }
  }

  async search(): Promise<void> {
    this.loading.set(true);
    try {
      this.list.set(await this.service.getList(this.buildFilter()));
    } catch {
      this.message.error(this.i18n.t('common.loadFail', 'Tải dữ liệu thất bại!'));
    } finally {
      this.loading.set(false);
    }
  }

  private buildFilter(): ManageEvsResultEmpFilter {
    const y = this.year();
    return {
      keyword: this.keyword().trim() || undefined,
      deptNo: this.deptNo() ?? undefined,
      year: y ? String(y.getFullYear()) : undefined,
      empOffice: this.empOffice() ?? undefined,
    };
  }

  openDetail(row: ManageEvsResultEmpDto): void {
    this.detailLocalName.set(row.localName);
    this.detailEmpId.set(row.empId ?? null);
  }

  /** Bản cũ: tiếng Hàn SQL_SEQMEAN=333, còn lại 335 (tham số = field form bỏ "seach_"). */
  exportUrl(): string {
    const f = this.buildFilter();
    return buildSqlMasterExportUrl(this.i18n.lang().startsWith('ko') ? '333' : '335', {
      CODE_NO: '',
      firstFlag: 'N',
      LIMIT: '',
      DEPT_NO: f.deptNo,
      KEY: f.keyword,
      EVS_YEAR: f.year,
      EMP_OFFICE: f.empOffice,
    });
  }

  codeLabel(opt: SyCodeOption): string {
    return opt.codeName || opt.nameVi || opt.codeNo;
  }
}
