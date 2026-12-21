import { CommonModule, formatDate } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzTreeNodeOptions } from 'ng-zorro-antd/core/tree';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableFilterList, NzTableModule } from 'ng-zorro-antd/table';
import * as XLSX from 'xlsx';

import { TABLE_PAGE_SIZE_OPTIONS } from '../../../core/config/table-pagination.config';
import { I18nService } from '../../../i18n/i18n.service';
import { quickFilterRows, sortByDate, sortByNumber, sortByText } from '../../../shared/ess-list-utils';
import { buildDeptTree } from '../../hrm/contract/contract-info.util';
import { ArPersonalListService, SyCodeOption } from '../ar-personal-list/ar-personal-list.service';
import {
  EMP_OFFICE_PARENT_CODE,
  EMP_TYPE_PARENT_CODE,
  UseOfAnnualLeaveFilter,
  UseOfAnnualLeaveListService,
  UseOfAnnualLeaveRow,
} from './use-of-annual-leave-list.service';
import { EmpSearchInputComponent } from '../../../shared/emp-search-input/emp-search-input.component';
import { DeptTreeSelectComponent } from '../../../shared/dept-tree-select/dept-tree-select.component';

/** Dòng hiển thị - các cột tổng tính sẵn giống biểu thức EL ở JSP cũ. */
interface ViewRow extends UseOfAnnualLeaveRow {
  /** Tổng phép năm = TOT_VAC_CNT + ADD_VAC + LAST_YEAR_VAC */
  totalVac: number;
  /** Đã nghỉ = USE_VAC + AFFIRM_USE_VAC + USE_VAC_CNT */
  usedVac: number;
  /** Còn lại = Tổng - Đã nghỉ */
  remainVac: number;
}

const n = (v: number | null | undefined): number => {
  const x = Number(v);
  return Number.isFinite(x) ? x : 0;
};

/**
 * Tình hình sử dụng phép năm (nội vụ và trưởng bộ phận) - port từ ess/viewDept/viewUseOfAnnualLeaveList.jsp.
 * Giống bản cũ: mở trang tự tải theo năm hiện tại; bộ lọc Mã NV/Họ tên, phòng ban (nhiều), trạng thái,
 * năm, loại NV; bảng lọc nhanh + lọc theo cột Phòng ban + sắp xếp + phân trang 50 dòng phía client.
 */
@Component({
  selector: 'app-use-of-annual-leave-list',
  standalone: true,
  imports: [
    EmpSearchInputComponent,
    CommonModule,
    FormsModule,
    NzButtonModule,
    NzCardModule,
    NzDatePickerModule,
    NzIconModule,
    NzInputModule,
    NzSelectModule,
    NzTableModule,
    DeptTreeSelectComponent,
  ],
  templateUrl: './use-of-annual-leave-list.component.html',
  styleUrl: './use-of-annual-leave-list.component.scss',
})
export class UseOfAnnualLeaveListComponent implements OnInit {
  private readonly service = inject(UseOfAnnualLeaveListService);
  private readonly codeService = inject(ArPersonalListService);
  private readonly message = inject(NzMessageService);
  protected readonly i18n = inject(I18nService);

  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  // Bản cũ mặc định 50 dòng/trang.
  protected readonly defaultPageSize = 50;

  protected readonly keyword = signal('');
  protected readonly selectedDeptCodes = signal<string[]>([]);
  protected readonly empOffice = signal<string | null>(null);
  protected readonly empTypeCode = signal<string | null>(null);
  /** Năm - bản cũ mặc định năm hiện tại. */
  protected readonly varYear = signal<Date | null>(new Date());

  protected readonly deptTreeNodes = signal<NzTreeNodeOptions[]>([]);
  protected readonly empOfficeOptions = signal<SyCodeOption[]>([]);
  protected readonly empTypeOptions = signal<SyCodeOption[]>([]);

  protected readonly rows = signal<ViewRow[]>([]);
  protected readonly loading = signal(false);
  protected readonly quickFilter = signal('');

  protected readonly filteredRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));

  /** Bộ lọc theo cột Phòng ban (giá trị duy nhất) - thay select lọc cột DataTables bản cũ. */
  protected readonly deptFilters = computed<NzTableFilterList>(() =>
    [...new Set(this.rows().map((r) => r.deptName ?? ''))]
      .filter((d) => !!d)
      .sort((a, b) => a.localeCompare(b))
      .map((d) => ({ text: d, value: d })),
  );
  protected readonly deptFilterFn = (selected: string[], row: ViewRow) => !selected?.length || selected.includes(row.deptName ?? '');

  protected readonly sortText = (key: keyof ViewRow) => sortByText<ViewRow>(key);
  protected readonly sortDate = (key: keyof ViewRow) => sortByDate<ViewRow>(key);
  protected readonly sortNumber = (key: keyof ViewRow) => sortByNumber<ViewRow>(key);

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    const [depts, empOffices, empTypes] = await Promise.all([
      this.codeService.getAuthorizedDepartments().catch(() => []),
      this.codeService.getCodeList(EMP_OFFICE_PARENT_CODE).catch(() => []),
      this.codeService.getCodeList(EMP_TYPE_PARENT_CODE).catch(() => []),
    ]);
    this.deptTreeNodes.set(buildDeptTree(depts));
    this.empOfficeOptions.set(empOffices);
    this.empTypeOptions.set(empTypes);
    // Bản cũ mở trang là truy vấn ngay theo năm hiện tại.
    await this.search();
  }

  protected codeLabel(opt: SyCodeOption): string {
    return opt.nameVi || opt.codeName || opt.codeNo;
  }

  /** Hiển thị số (bỏ số 0 thừa, làm tròn 2 chữ số). */
  protected num(v: number | null | undefined): string {
    if (v == null || (v as unknown) === '') return '';
    return String(Math.round(n(v) * 100) / 100);
  }

  private buildFilter(): UseOfAnnualLeaveFilter {
    const year = this.varYear();
    return {
      keyword: this.keyword().trim() || undefined,
      deptNos: this.selectedDeptCodes().join(',') || undefined,
      empOffice: this.empOffice() || undefined,
      empTypeCode: this.empTypeCode() || undefined,
      varYear: year ? String(year.getFullYear()) : undefined,
    };
  }

  async search(): Promise<void> {
    this.loading.set(true);
    try {
      const list = await this.service.getList(this.buildFilter());
      this.rows.set(list.map((r) => this.toViewRow(r)));
    } catch {
      this.rows.set([]);
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.loading.set(false);
    }
  }

  private toViewRow(r: UseOfAnnualLeaveRow): ViewRow {
    const totalVac = n(r.totVacCnt) + n(r.addVac) + n(r.lastYearVac);
    const usedVac = n(r.useVac) + n(r.affirmUseVac) + n(r.useVacCnt);
    return { ...r, totalVac, usedVac, remainVac: totalVac - usedVac };
  }

  /** Xuất Excel (.xlsx) toàn bộ dòng đang lọc - cùng cột với bảng trên màn hình. */
  exportExcel(): void {
    const t = (k: string, f: string) => this.i18n.t(k, f);
    const header = [
      'NO',
      t('org.title.EMPID', 'Mã nhân viên'),
      t('org.title.LOCAL_NAME', 'Họ tên'),
      t('ess.infoApply.DEPT_NAME', 'Phòng ban'),
      t('org.title.DATE_STARTED', 'Ngày vào làm'),
      t('ar.viewVacEmpList.YINIANNIANJIA.b', 'Còn lại năm ngoái'),
      t('ess.infoApply.sum_year_leave_days', 'Tổng phép năm'),
      t('ar.viewVacEmpList.SHENGCHENGNIANJIA.b', 'Tạo phép năm'),
      t('ar.viewVacEmpList.TESHUNIANJIA.b', 'Đặc biệt'),
      t('ess.infoApply.nianjiashiyong', 'Đã nghỉ'),
      t('ess.infoApply.nianjiashengyu', 'Còn lại'),
      t('org.title.REMARK', 'Ghi chú'),
    ];
    const toNum = (v: number | null | undefined) => (v == null ? '' : Math.round(n(v) * 100) / 100);
    const data = this.filteredRows().map((r, i) => [
      i + 1,
      r.empId ?? '',
      r.localName ?? '',
      r.deptName ?? '',
      r.dateStarted ?? '',
      toNum(r.lastYearVac),
      toNum(r.totalVac),
      toNum(r.totVacCnt),
      toNum(r.addVac),
      toNum(r.usedVac),
      toNum(r.remainVac),
      r.remark ?? '',
    ]);
    const ws = XLSX.utils.aoa_to_sheet([header, ...data]);
    ws['!cols'] = [6, 12, 22, 30, 12, 12, 12, 12, 10, 10, 10, 30].map((wch) => ({ wch }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
    XLSX.writeFile(wb, `UseOfAnnualLeave_${formatDate(new Date(), 'yyyyMMddHHmmss', 'en-US')}.xlsx`);
  }
}
