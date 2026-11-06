import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { NzTreeNodeOptions } from 'ng-zorro-antd/core/tree';
import { NzTreeSelectModule } from 'ng-zorro-antd/tree-select';
import * as XLSX from 'xlsx';

import { I18nService } from '../../../i18n/i18n.service';
import {
  AuthorizedDeptNode,
  ManageEvsResultEmpDto,
  ManageEvsResultEmpFilter,
  ManageEvsResultEmpListService,
  SyCodeOption,
} from './manage-evs-result-emp-list.service';

import { TABLE_PAGE_SIZE_OPTIONS, TABLE_DEFAULT_PAGE_SIZE } from '../../../core/config/table-pagination.config';

/** Trạng thái làm việc (SY_CODE 15118), mặc định "Đang làm việc" (15119) như dự án cũ. */
const EMP_OFFICE_PARENT_CODE = '15118';
const EMP_OFFICE_ACTIVE_CODE = '15119';

const GRADE_COLOR: Record<string, string> = {
  EX: 'success',
  VG: 'processing',
  GD: 'cyan',
  NI: 'warning',
  UN: 'error',
};

/** Các cột kết quả đánh giá - đúng thứ tự cột của JSP cũ. */
const GRADE_FIELDS = ['evsMonth6', 'evsMonth12', 'evsYearEv', 'evsMonth13'] as const;
type GradeField = (typeof GRADE_FIELDS)[number];

/**
 * Kết quả đánh giá nhân viên phòng ban - port từ
 * Hanwha_HAE/WebRoot/WEB-INF/view/ess/viewDept/viewManageEvsResultEmpList.jsp
 * (viewDeptPerCtroller#viewManageEvsResultEmpList, SQL viewManageEvsResultEmpHAE).
 */
@Component({
  selector: 'app-manage-evs-result-emp-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NzButtonModule,
    NzCardModule,
    NzFormModule,
    NzGridModule,
    NzIconModule,
    NzInputModule,
    NzInputNumberModule,
    NzSelectModule,
    NzTableModule,
    NzTagModule,
    NzTreeSelectModule,
  ],
  templateUrl: './manage-evs-result-emp-list.component.html',
  styleUrl: './manage-evs-result-emp-list.component.scss',
})
export class ManageEvsResultEmpListComponent implements OnInit {
  /** Danh sách số dòng/trang dùng chung - core/config/table-pagination.config.ts */
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;

  private readonly service = inject(ManageEvsResultEmpListService);
  private readonly message = inject(NzMessageService);
  protected readonly i18n = inject(I18nService);

  protected readonly loading = signal(false);
  protected readonly list = signal<ManageEvsResultEmpDto[]>([]);

  protected readonly keyword = signal('');
  protected readonly deptNo = signal<string | null>(null);
  protected readonly year = signal<number | null>(new Date().getFullYear());
  protected readonly empOffice = signal<string | null>(EMP_OFFICE_ACTIVE_CODE);

  protected readonly deptTreeNodes = signal<NzTreeNodeOptions[]>([]);
  protected readonly empOfficeOptions = signal<SyCodeOption[]>([]);

  protected readonly gradeFields = GRADE_FIELDS;

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    await Promise.all([this.loadFilterOptions(), this.search()]);
  }

  private async loadFilterOptions(): Promise<void> {
    try {
      const [deptList, empOfficeList] = await Promise.all([
        this.service.getAuthorizedDepartments(),
        this.service.getCodeList(EMP_OFFICE_PARENT_CODE),
      ]);
      this.deptTreeNodes.set(this.buildDeptTree(deptList));
      this.empOfficeOptions.set(empOfficeList);
    } catch {
      // im lặng bỏ qua - danh sách bộ lọc trống không chặn việc tra cứu chính
    }
  }

  private buildDeptTree(flatList: AuthorizedDeptNode[]): NzTreeNodeOptions[] {
    const nodeMap = new Map<string, NzTreeNodeOptions>();
    const childKeys = new Map<string, string[]>();

    flatList.forEach((item) => {
      nodeMap.set(item.id, { key: item.id, title: item.text, isLeaf: true });
    });

    const roots: NzTreeNodeOptions[] = [];
    flatList.forEach((item) => {
      if (item.parent && item.parent !== '0' && nodeMap.has(item.parent)) {
        const siblings = childKeys.get(item.parent) ?? [];
        siblings.push(item.id);
        childKeys.set(item.parent, siblings);
      } else {
        const node = nodeMap.get(item.id);
        if (node) {
          roots.push(node);
        }
      }
    });

    nodeMap.forEach((node, id) => {
      const children = childKeys.get(id);
      if (children && children.length) {
        node.isLeaf = false;
        node.children = children.map((childId) => nodeMap.get(childId)!).filter(Boolean);
      }
    });

    return roots;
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

  clearSearch(): void {
    this.keyword.set('');
    this.deptNo.set(null);
    this.year.set(new Date().getFullYear());
    this.empOffice.set(EMP_OFFICE_ACTIVE_CODE);
    this.search();
  }

  private buildFilter(): ManageEvsResultEmpFilter {
    return {
      keyword: this.keyword().trim() || undefined,
      deptNo: this.deptNo() ?? undefined,
      year: this.year() ? String(this.year()) : undefined,
      empOffice: this.empOffice() ?? undefined,
    };
  }

  gradeColor(value?: string): string | undefined {
    return value ? GRADE_COLOR[value] : undefined;
  }

  gradeValue(row: ManageEvsResultEmpDto, field: GradeField): string | undefined {
    return row[field];
  }

  exportExcel(): void {
    if (!this.list().length) {
      this.message.warning(this.i18n.t('common.noData', 'Không có dữ liệu'));
      return;
    }
    const header = [
      this.i18n.t('common.year', 'Năm'),
      this.i18n.t('common.empName', 'Họ tên'),
      this.i18n.t('common.empId', 'Mã NV'),
      this.i18n.t('common.deptName', 'Phòng ban'),
      this.i18n.t('vmer.col.firstHalf', 'Nửa năm đầu'),
      this.i18n.t('vmer.col.secondHalf', 'Nửa năm sau'),
      this.i18n.t('hr.viewEvaluate.title.EV_ACHI', 'Thành tích'),
      this.i18n.t('hr.viewEvaluate.title.EV_ABIL', 'Năng lực'),
    ];
    const data: string[][] = [header];
    this.list().forEach((row) => {
      data.push([
        row.evsYear ?? '',
        row.localName ?? '',
        row.empId ?? '',
        row.deptName ?? '',
        ...GRADE_FIELDS.map((field) => row[field] ?? ''),
      ]);
    });
    const worksheet = XLSX.utils.aoa_to_sheet(data);
    worksheet['!cols'] = [{ wch: 8 }, { wch: 28 }, { wch: 12 }, { wch: 36 }, { wch: 14 }, { wch: 14 }, { wch: 14 }, { wch: 14 }];
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Sheet1');
    XLSX.writeFile(workbook, 'ManageEvsResultEmpList.xlsx');
  }
}
