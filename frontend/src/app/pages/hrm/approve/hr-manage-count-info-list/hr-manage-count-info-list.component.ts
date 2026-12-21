import { CommonModule, formatDate } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzTreeNodeOptions } from 'ng-zorro-antd/core/tree';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule, NzTableQueryParams } from 'ng-zorro-antd/table';
import { NzTagModule } from 'ng-zorro-antd/tag';
import * as XLSX from 'xlsx';

import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../../../core/config/table-pagination.config';
import { I18nService } from '../../../../i18n/i18n.service';
import {
  AttendanceExForBatchService,
  SyCodeOption,
} from '../../../ess/attendance-ex-for-batch/attendance-ex-for-batch.service';
import {
  AuthorizedDeptNode,
  HMCI_DEFAULT_COLUMNS,
  HMCI_OPTIONAL_GROUPS,
  HmciColumnDef,
  HmciColumnTemplate,
  HmciFilter,
  HmciRow,
  HrManageCountInfoListService,
} from './hr-manage-count-info-list.service';
import { EmpSearchInputComponent } from '../../../../shared/emp-search-input/emp-search-input.component';
import { DeptTreeSelectComponent } from '../../../../shared/dept-tree-select/dept-tree-select.component';
import { QuickFilterComponent } from '../../../../shared/quick-filter/quick-filter.component';
import { quickFilterRows } from '../../../../shared/ess-list-utils';

const POST_FAMILY_PARENT_CODE = '14015812';
const EMP_TYPE_PARENT_CODE = '13864';
const EMP_OFFICE_PARENT_CODE = '15118';
const EMP_OFFICE_ACTIVE_CODE = '15119';
/** Lưu lựa chọn cột tùy chọn của người dùng trên trình duyệt. */
const STORAGE_KEY = 'hmci.selectedColumns';

/** Thứ tự chuẩn của cột tùy chọn (theo HMCI_OPTIONAL_GROUPS). */
const OPTIONAL_KEY_ORDER = HMCI_OPTIONAL_GROUPS.flatMap((g) => g.columns.map((c) => c.key));
const ALL_OPTIONAL_KEYS = new Set(OPTIONAL_KEY_ORDER);

/** Sắp xếp + lọc key theo thứ tự chuẩn (bỏ key lạ/không còn tồn tại). */
function orderOptionalKeys(keys: Iterable<string>): string[] {
  const set = new Set(keys);
  return OPTIONAL_KEY_ORDER.filter((k) => set.has(k));
}

function templateKeys(template: HmciColumnTemplate): string[] {
  return orderOptionalKeys((template.columnKeys ?? '').split(',').map((k) => k.trim()));
}

/** Biểu mẫu đầu tiên có đúng tập cột `keys` (không xét thứ tự). */
function findTemplateByKeys(templates: HmciColumnTemplate[], keys: Iterable<string>): HmciColumnTemplate | undefined {
  const target = orderOptionalKeys(keys).join(',');
  return target ? templates.find((t) => templateKeys(t).join(',') === target) : undefined;
}

/**
 * Quản lý thống kê nhân sự (/hrm/approve/ManageCountInfoList) - xem HrManageCountInfoController.
 * Danh sách nhân viên toàn công ty với cột mặc định + "Chọn thêm cột hiển thị" (backend chỉ tính các cột
 * được chọn) + "Xuất excel" (.xlsx) theo đúng các cột đang hiển thị.
 * Bộ cột đã chọn có thể lưu thành "biểu mẫu" (SY_USER_COLUMN_TEMPLATE, theo người dùng) để chọn lại lần sau.
 */
@Component({
  selector: 'app-hr-manage-count-info-list',
  standalone: true,
  imports: [
    QuickFilterComponent,
    EmpSearchInputComponent,
    CommonModule,
    FormsModule,
    NzButtonModule,
    NzCardModule,
    NzCheckboxModule,
    NzDatePickerModule,
    NzFormModule,
    NzGridModule,
    NzIconModule,
    NzInputModule,
    NzModalModule,
    NzSelectModule,
    NzTableModule,
    NzTagModule,
    DeptTreeSelectComponent,
  ],
  templateUrl: './hr-manage-count-info-list.component.html',
  styleUrl: './hr-manage-count-info-list.component.scss',
})
export class HrManageCountInfoListComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;

  private readonly service = inject(HrManageCountInfoListService);
  private readonly codeService = inject(AttendanceExForBatchService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  protected readonly i18n = inject(I18nService);

  protected readonly defaultColumns = HMCI_DEFAULT_COLUMNS;
  protected readonly optionalGroups = HMCI_OPTIONAL_GROUPS;

  // ===== Bộ lọc =====
  protected readonly keyword = signal('');
  protected readonly selectedDeptCodes = signal<string[]>([]);
  protected readonly empOffice = signal<string | null>(EMP_OFFICE_ACTIVE_CODE);
  protected readonly empTypeCode = signal<string | null>(null);
  protected readonly postFamily = signal<string | null>(null);
  protected readonly joinDateRange = signal<Date[]>([]);
  protected readonly leftDateRange = signal<Date[]>([]);

  protected readonly deptTreeNodes = signal<NzTreeNodeOptions[]>([]);
  protected readonly empOfficeOptions = signal<SyCodeOption[]>([]);
  protected readonly empTypeOptions = signal<SyCodeOption[]>([]);
  protected readonly postFamilyOptions = signal<SyCodeOption[]>([]);

  // ===== Cột hiển thị =====
  /** Các cột tùy chọn đang áp dụng (theo thứ tự khai báo HMCI_OPTIONAL_GROUPS). */
  protected readonly selectedOptionalKeys = signal<string[]>(this.loadSavedColumns());
  protected readonly optionalColumns = computed<HmciColumnDef[]>(() => {
    const selected = new Set(this.selectedOptionalKeys());
    return HMCI_OPTIONAL_GROUPS.flatMap((g) => g.columns).filter((c) => selected.has(c.key));
  });
  protected readonly visibleColumns = computed<HmciColumnDef[]>(() => [...HMCI_DEFAULT_COLUMNS, ...this.optionalColumns()]);

  /** Modal chọn cột: bản nháp để có thể Hủy. */
  protected readonly columnModalVisible = signal(false);
  protected readonly draftKeys = signal<Set<string>>(new Set());

  // ===== Biểu mẫu cột (lưu trên server theo người dùng) =====
  protected readonly templates = signal<HmciColumnTemplate[]>([]);
  /** Biểu mẫu khớp đúng các cột đang hiển thị (để ô chọn biểu mẫu tự hiện tên). */
  protected readonly activeTemplateNo = computed<number | null>(
    () => findTemplateByKeys(this.templates(), this.selectedOptionalKeys())?.templateNo ?? null,
  );
  /** Biểu mẫu khớp đúng các cột đang tick trong modal. */
  protected readonly draftTemplate = computed(() => findTemplateByKeys(this.templates(), this.draftKeys()));
  protected readonly saveTemplateVisible = signal(false);
  protected readonly templateName = signal('');
  protected readonly savingTemplate = signal(false);

  // ===== Bảng =====
  protected readonly listLoading = signal(false);
  protected readonly exporting = signal(false);
  protected readonly rows = signal<HmciRow[]>([]);

  /** Lọc nhanh trên dữ liệu đã tải. */
  protected readonly quickFilter = signal('');
  protected readonly filteredRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));
  protected readonly pageIndex = signal(1);
  protected readonly pageSize = signal(TABLE_DEFAULT_PAGE_SIZE);
  protected readonly total = signal(0);

  private drawCounter = 0;

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    await Promise.all([this.loadFilterOptions(), this.loadTemplates()]);
    await this.search();
  }

  private async loadFilterOptions(): Promise<void> {
    try {
      const [deptList, empOfficeList, empTypeList, postFamilyList] = await Promise.all([
        this.service.getDepartments(),
        this.codeService.getCodeList(EMP_OFFICE_PARENT_CODE),
        this.codeService.getCodeList(EMP_TYPE_PARENT_CODE),
        this.codeService.getCodeList(POST_FAMILY_PARENT_CODE),
      ]);
      this.deptTreeNodes.set(this.buildDeptTree(deptList));
      this.empOfficeOptions.set(empOfficeList);
      this.empTypeOptions.set(empTypeList);
      this.postFamilyOptions.set(postFamilyList);
    } catch {
      // Bỏ qua - danh mục bộ lọc trống không chặn việc tra cứu chính.
    }
  }

  private buildDeptTree(flatList: AuthorizedDeptNode[]): NzTreeNodeOptions[] {
    const nodeMap = new Map<string, NzTreeNodeOptions>();
    flatList.forEach((item) => nodeMap.set(item.id, { key: item.id, title: item.text, isLeaf: true, children: [] }));
    const roots: NzTreeNodeOptions[] = [];
    flatList.forEach((item) => {
      const node = nodeMap.get(item.id)!;
      const parent = item.parent && item.parent !== '0' ? nodeMap.get(item.parent) : undefined;
      if (parent) {
        parent.children!.push(node);
        parent.isLeaf = false;
      } else {
        roots.push(node);
      }
    });
    return roots;
  }

  // ===== Tra cứu =====
  async search(): Promise<void> {
    this.pageIndex.set(1);
    await this.loadPage();
  }

  clearSearch(): void {
    this.keyword.set('');
    this.selectedDeptCodes.set([]);
    this.empOffice.set(EMP_OFFICE_ACTIVE_CODE);
    this.empTypeCode.set(null);
    this.postFamily.set(null);
    this.joinDateRange.set([]);
    this.leftDateRange.set([]);
    void this.search();
  }

  async onQueryParamsChange(params: NzTableQueryParams): Promise<void> {
    this.pageIndex.set(params.pageIndex);
    this.pageSize.set(params.pageSize);
    await this.loadPage();
  }

  private buildFilter(): HmciFilter {
    const [joinFrom, joinTo] = this.joinDateRange() ?? [];
    const [leftFrom, leftTo] = this.leftDateRange() ?? [];
    return {
      keyword: this.keyword().trim() || undefined,
      deptNos: this.selectedDeptCodes().join(',') || undefined,
      empOffice: this.empOffice() ?? undefined,
      empTypeCode: this.empTypeCode() ?? undefined,
      postFamily: this.postFamily() ?? undefined,
      joinDateFrom: this.toApiDate(joinFrom),
      joinDateTo: this.toApiDate(joinTo),
      leftDateFrom: this.toApiDate(leftFrom),
      leftDateTo: this.toApiDate(leftTo),
      columns: this.selectedOptionalKeys().join(',') || undefined,
    };
  }

  private toApiDate(value: Date | null | undefined): string | undefined {
    return value ? formatDate(value, 'dd/MM/yyyy', 'en-US') : undefined;
  }

  private async loadPage(): Promise<void> {
    this.listLoading.set(true);
    try {
      const start = (this.pageIndex() - 1) * this.pageSize();
      const draw = ++this.drawCounter;
      const res = await this.service.getPageList(this.buildFilter(), draw, start, this.pageSize());
      // Bỏ kết quả của request cũ nếu người dùng đã bấm tra cứu/đổi trang tiếp.
      if (draw !== this.drawCounter) {
        return;
      }
      this.rows.set(res.data ?? []);
      this.total.set(res.recordsTotal ?? 0);
    } catch (err) {
      this.showError(err);
    } finally {
      this.listLoading.set(false);
    }
  }

  private showError(err: unknown): void {
    const body = (err as { error?: { messageKey?: string; message?: string } })?.error;
    if (body?.messageKey) {
      this.message.error(this.i18n.t(body.messageKey, body.message ?? 'Tải dữ liệu thất bại'));
    } else {
      this.message.error(this.i18n.t('hmci.msg.loadFailed', 'Tải dữ liệu thất bại'));
    }
  }

  // ===== Hiển thị ô =====
  protected cellValue(row: HmciRow, col: HmciColumnDef): string | number {
    if (col.key === 'workMonths') {
      return this.formatSeniority(row.workMonths);
    }
    const value = row[col.key];
    return value === null || value === undefined ? '' : value;
  }

  private formatSeniority(months: number | null | undefined): string {
    if (months === null || months === undefined || months < 0) {
      return '';
    }
    const years = Math.floor(months / 12);
    const rest = months % 12;
    return `${years} ${this.i18n.t('hmci.unit.year', 'năm')} ${rest} ${this.i18n.t('hmci.unit.month', 'tháng')}`;
  }

  // ===== Chọn thêm cột hiển thị =====
  openColumnModal(): void {
    this.draftKeys.set(new Set(this.selectedOptionalKeys()));
    this.columnModalVisible.set(true);
  }

  isDraftChecked(key: string): boolean {
    return this.draftKeys().has(key);
  }

  toggleDraft(key: string, checked: boolean): void {
    const next = new Set(this.draftKeys());
    if (checked) {
      next.add(key);
    } else {
      next.delete(key);
    }
    this.draftKeys.set(next);
  }

  groupCheckState(groupIndex: number): 'all' | 'some' | 'none' {
    const keys = HMCI_OPTIONAL_GROUPS[groupIndex].columns.map((c) => c.key);
    const count = keys.filter((k) => this.draftKeys().has(k)).length;
    return count === 0 ? 'none' : count === keys.length ? 'all' : 'some';
  }

  toggleGroup(groupIndex: number, checked: boolean): void {
    const next = new Set(this.draftKeys());
    HMCI_OPTIONAL_GROUPS[groupIndex].columns.forEach((c) => (checked ? next.add(c.key) : next.delete(c.key)));
    this.draftKeys.set(next);
  }

  clearDraft(): void {
    this.draftKeys.set(new Set());
  }

  cancelColumnModal(): void {
    this.columnModalVisible.set(false);
  }

  async applyColumns(): Promise<void> {
    this.columnModalVisible.set(false);
    await this.setOptionalColumns(orderOptionalKeys(this.draftKeys()));
  }

  /** Đổi bộ cột tùy chọn + ghi nhớ trên trình duyệt + tải lại dữ liệu. */
  private async setOptionalColumns(keys: string[]): Promise<void> {
    this.selectedOptionalKeys.set(keys);
    this.saveColumns(keys);
    // Backend chỉ trả dữ liệu cột đã chọn nên phải tải lại trang hiện tại.
    await this.loadPage();
  }

  // ===== Biểu mẫu cột =====
  private async loadTemplates(): Promise<void> {
    try {
      this.templates.set(await this.service.getTemplates());
    } catch {
      // Không tải được biểu mẫu (vd. chưa chạy DDL) - màn hình vẫn dùng chọn cột thủ công.
      this.templates.set([]);
    }
  }

  /** Chọn biểu mẫu ở khối tìm kiếm: áp dụng ngay bộ cột của biểu mẫu. */
  async applyTemplate(templateNo: number | null): Promise<void> {
    const template = this.templates().find((t) => t.templateNo === templateNo);
    if (!template) {
      return;
    }
    await this.setOptionalColumns(templateKeys(template));
  }

  /** Chọn biểu mẫu trong modal: chỉ nạp vào bản nháp, bấm Áp dụng mới đổi bảng. */
  loadTemplateToDraft(templateNo: number | null): void {
    const template = this.templates().find((t) => t.templateNo === templateNo);
    if (template) {
      this.draftKeys.set(new Set(templateKeys(template)));
    }
  }

  openSaveTemplate(): void {
    if (!this.draftKeys().size) {
      this.message.warning(this.i18n.t('hmci.template.msg.noColumns', 'Chưa chọn cột nào để lưu biểu mẫu'));
      return;
    }
    this.templateName.set(this.draftTemplate()?.templateName ?? '');
    this.saveTemplateVisible.set(true);
  }

  cancelSaveTemplate(): void {
    this.saveTemplateVisible.set(false);
  }

  confirmSaveTemplate(): void {
    const name = this.templateName().trim();
    if (!name) {
      this.message.warning(this.i18n.t('hmci.template.msg.nameRequired', 'Vui lòng nhập tên biểu mẫu'));
      return;
    }
    const existing = this.templates().find((t) => t.templateName.trim().toUpperCase() === name.toUpperCase());
    if (!existing) {
      void this.doSaveTemplate(name);
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('common.confirm', 'Xác nhận'),
      nzContent: `${this.i18n.t('hmci.template.confirmOverwrite', 'Biểu mẫu đã tồn tại, ghi đè bằng các cột đang chọn?')} (${existing.templateName})`,
      nzOnOk: () => this.doSaveTemplate(name),
    });
  }

  private async doSaveTemplate(name: string): Promise<void> {
    this.savingTemplate.set(true);
    try {
      const res = await this.service.saveTemplate(name, orderOptionalKeys(this.draftKeys()));
      if (!res.success) {
        this.message.warning(this.i18n.t(res.messageKey ?? 'common.saveFail', res.message ?? 'Lưu thất bại!'));
        return;
      }
      this.message.success(this.i18n.t(res.messageKey ?? 'common.saveSuccess', 'Lưu thành công!'));
      this.saveTemplateVisible.set(false);
      await this.loadTemplates();
    } catch (err) {
      this.showActionError(err, 'common.saveFail', 'Lưu thất bại!');
    } finally {
      this.savingTemplate.set(false);
    }
  }

  confirmDeleteTemplate(): void {
    const template = this.draftTemplate();
    if (!template) {
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('hmci.template.btn.delete', 'Xóa biểu mẫu'),
      nzContent: `${this.i18n.t('common.confirmDelete', 'Bạn có chắc muốn xóa không?')} (${template.templateName})`,
      nzOkDanger: true,
      nzOnOk: () => this.doDeleteTemplate(template.templateNo),
    });
  }

  private async doDeleteTemplate(templateNo: number): Promise<void> {
    try {
      const res = await this.service.deleteTemplate(templateNo);
      if (!res.success) {
        this.message.warning(this.i18n.t(res.messageKey ?? 'common.deleteFail', res.message ?? 'Xóa thất bại!'));
      } else {
        this.message.success(this.i18n.t(res.messageKey ?? 'common.deleteSuccess', 'Xóa thành công!'));
      }
      await this.loadTemplates();
    } catch (err) {
      this.showActionError(err, 'common.deleteFail', 'Xóa thất bại!');
    }
  }

  private showActionError(err: unknown, fallbackKey: string, fallback: string): void {
    const body = (err as { error?: { messageKey?: string; message?: string } })?.error;
    this.message.error(this.i18n.t(body?.messageKey ?? fallbackKey, body?.message ?? fallback));
  }

  removeColumn(key: string): void {
    const next = this.selectedOptionalKeys().filter((k) => k !== key);
    this.selectedOptionalKeys.set(next);
    this.saveColumns(next);
  }

  private loadSavedColumns(): string[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((k): k is string => typeof k === 'string' && ALL_OPTIONAL_KEYS.has(k)) : [];
    } catch {
      return [];
    }
  }

  private saveColumns(keys: string[]): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(keys));
    } catch {
      // localStorage bị chặn - chỉ mất ghi nhớ lựa chọn, không ảnh hưởng chức năng.
    }
  }

  // ===== Xuất Excel =====
  async exportExcel(): Promise<void> {
    if (!this.total()) {
      this.message.warning(this.i18n.t('common.noData', 'Không có dữ liệu'));
      return;
    }
    this.exporting.set(true);
    try {
      // length = 0: backend trả toàn bộ dòng khớp bộ lọc (không chỉ trang đang xem).
      const res = await this.service.getPageList(this.buildFilter(), 0, 0, 0);
      const data = res.data ?? [];
      const columns = this.visibleColumns();
      const header = [this.i18n.t('common.stt', 'STT'), ...columns.map((c) => this.i18n.t(c.labelKey, c.fallback))];
      const aoa: (string | number)[][] = [header];
      data.forEach((row, idx) => aoa.push([idx + 1, ...columns.map((c) => this.cellValue(row, c))]));

      const worksheet = XLSX.utils.aoa_to_sheet(aoa);
      worksheet['!cols'] = [{ wch: 6 }, ...columns.map((c) => ({ wch: c.excelWidth ?? 16 }))];
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'HR Statistics');
      XLSX.writeFile(workbook, `hr_statistics_${formatDate(new Date(), 'yyyyMMdd_HHmm', 'en-US')}.xlsx`);
    } catch (err) {
      this.showError(err);
    } finally {
      this.exporting.set(false);
    }
  }
}
