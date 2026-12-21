import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzTreeNodeOptions } from 'ng-zorro-antd/core/tree';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';

import { TABLE_PAGE_SIZE_OPTIONS } from '../../../core/config/table-pagination.config';
import { I18nService } from '../../../i18n/i18n.service';
import { EmpPositionHistoryModalComponent } from '../../../shared/emp-position-history-modal/emp-position-history-modal.component';
import { buildDeptTreeNodes, downloadXlsx, quickFilterRows } from '../../../shared/ess-list-utils';
import { ManageEmpPositionInfoService, SyCodeOption } from '../manage-emp-position-info-list/manage-emp-position-info-list.service';
import { DeptPersonalInfoFilter, DeptPersonalInfoManageListService, DeptPersonalInfoRow } from './dept-personal-info-manage-list.service';
import { EmpSearchInputComponent } from '../../../shared/emp-search-input/emp-search-input.component';
import { DeptTreeSelectComponent } from '../../../shared/dept-tree-select/dept-tree-select.component';

const EMP_TYPE_PARENT_CODE = '13864';
const EMP_OFFICE_PARENT_CODE = '15118';
const NATIONALITY_PARENT_CODE = '870';

/**
 * Thông tin nhân sự phòng ban (/ess/viewDept/viewDeptPersonalInfoManageList) - port
 * ess/viewDept/viewDeptPersonalInfoManageList.jsp (viewDeptPerCtroller#viewDeptPersonalInfoManageList):
 * lọc Phòng ban / Mã NV-Họ tên / Loại NV / Trạng thái / Quốc tịch, tự tra cứu khi mở trang,
 * mỗi nhân viên 1 thẻ (ảnh + thông tin), lọc nhanh, 50 thẻ/trang; bấm Họ tên mở popup quá trình điều động;
 * Excel theo file mẫu 141 (tiếng Hàn: 321) kèm ảnh như bản cũ.
 */
@Component({
  selector: 'app-dept-personal-info-manage-list',
  standalone: true,
  imports: [
    EmpSearchInputComponent,
    CommonModule,
    FormsModule,
    NzButtonModule,
    NzCardModule,
    NzFormModule,
    NzIconModule,
    NzInputModule,
    NzSelectModule,
    NzTableModule,
    DeptTreeSelectComponent,
    EmpPositionHistoryModalComponent,
  ],
  templateUrl: './dept-personal-info-manage-list.component.html',
  styleUrl: './dept-personal-info-manage-list.component.scss',
})
export class DeptPersonalInfoManageListComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;

  private readonly service = inject(DeptPersonalInfoManageListService);
  private readonly codeService = inject(ManageEmpPositionInfoService);
  private readonly message = inject(NzMessageService);
  protected readonly i18n = inject(I18nService);

  protected readonly deptNo = signal<string | null>(null);
  protected readonly keyword = signal('');
  protected readonly empTypeCode = signal<string | null>(null);
  protected readonly empOffice = signal<string | null>(null);
  protected readonly nationalityCode = signal<string | null>(null);
  protected readonly quickFilter = signal('');

  protected readonly deptTreeNodes = signal<NzTreeNodeOptions[]>([]);
  protected readonly empTypeOptions = signal<SyCodeOption[]>([]);
  protected readonly empOfficeOptions = signal<SyCodeOption[]>([]);
  protected readonly nationalityOptions = signal<SyCodeOption[]>([]);

  protected readonly loading = signal(false);
  protected readonly exporting = signal(false);
  protected readonly rows = signal<DeptPersonalInfoRow[]>([]);
  protected readonly filteredRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));
  protected readonly historyPersonId = signal<string | null>(null);

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    await this.loadFilterOptions();
    await this.search();
  }

  private async loadFilterOptions(): Promise<void> {
    try {
      const [depts, empTypes, empOffices, nationalities] = await Promise.all([
        this.codeService.getAuthorizedDepartments(),
        this.codeService.getCodeList(EMP_TYPE_PARENT_CODE),
        this.codeService.getCodeList(EMP_OFFICE_PARENT_CODE),
        this.codeService.getCodeList(NATIONALITY_PARENT_CODE),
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

  private buildFilter(): DeptPersonalInfoFilter {
    return {
      deptNo: this.deptNo() ?? undefined,
      keyword: this.keyword().trim() || undefined,
      empTypeCode: this.empTypeCode() ?? undefined,
      empOffice: this.empOffice() ?? undefined,
      nationalityCode: this.nationalityCode() ?? undefined,
    };
  }

  /** Bản cũ: tiếng Hàn dùng file mẫu 321, còn lại 141. */
  async exportExcel(): Promise<void> {
    if (this.exporting()) return;
    this.exporting.set(true);
    try {
      const template = this.i18n.lang().startsWith('ko') ? '321' : '141';
      downloadXlsx(await this.service.exportExcel(template, this.buildFilter()), 'DeptPersonalInfo');
    } catch {
      this.message.error(this.i18n.t('pa.insurance.title.exportFaild', 'Kết xuất thất bại!'));
    } finally {
      this.exporting.set(false);
    }
  }

  photoUrl(path?: string): string | null {
    const p = (path ?? '').trim();
    if (!p) return null;
    if (/^(https?:)?\/\//i.test(p) || p.startsWith('data:') || p.startsWith('/')) return p;
    return '/' + p;
  }

  codeLabel(opt: SyCodeOption): string {
    return opt.codeName || opt.nameVi || opt.codeNo;
  }
}
