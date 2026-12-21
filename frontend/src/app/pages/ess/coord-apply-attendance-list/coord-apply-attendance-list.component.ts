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
import { NzTableModule } from 'ng-zorro-antd/table';
import * as XLSX from 'xlsx';

import { TABLE_PAGE_SIZE_OPTIONS } from '../../../core/config/table-pagination.config';
import { I18nService } from '../../../i18n/i18n.service';

import { AttendanceSearchService, ItemOption } from '../../ar/attendance-search/attendance-search.service';
import { CardRecordDayService, ShiftOption } from '../../ar/card-record-day/card-record-day.service';
import { buildDeptTree } from '../../hrm/contract/contract-info.util';
import { ArPersonalListService, SyCodeOption } from '../ar-personal-list/ar-personal-list.service';
import { POST_FAMILY_PARENT_CODE } from '../attendance-ex-for-batch/attendance-ex-for-batch.service';
import {
  CoordApplyAttendanceFilter,
  CoordApplyAttendanceListService,
  CoordApplyAttendanceRow,
  EMP_OFFICE_PARENT_CODE,
  EMP_TYPE_PARENT_CODE,
} from './coord-apply-attendance-list.service';
import { EmpSearchInputComponent } from '../../../shared/emp-search-input/emp-search-input.component';
import { DeptTreeSelectComponent } from '../../../shared/dept-tree-select/dept-tree-select.component';

function addDays(base: Date, days: number): Date {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  d.setDate(d.getDate() + days);
  return d;
}

/**
 * Tra cứu chấm công nhân viên phòng ban mình phụ trách - port từ
 * ess/infoApplyAttendance/viewCoordApplyAttendanceInfoList.jsp.
 * Bộ lọc: Mã NV/Họ tên, phòng ban (nhiều), thời gian, nhóm NV (nhiều), ca, loại NV,
 * trạng thái, phân loại chấm công (nhiều). Bảng tải toàn bộ, lọc nhanh + phân trang phía client như DataTables cũ.
 */
@Component({
  selector: 'app-coord-apply-attendance-list',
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
  templateUrl: './coord-apply-attendance-list.component.html',
  styleUrl: './coord-apply-attendance-list.component.scss',
})
export class CoordApplyAttendanceListComponent implements OnInit {
  private readonly service = inject(CoordApplyAttendanceListService);
  private readonly deptService = inject(ArPersonalListService);
  private readonly shiftService = inject(CardRecordDayService);
  private readonly itemService = inject(AttendanceSearchService);
  private readonly message = inject(NzMessageService);
  protected readonly i18n = inject(I18nService);

  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  // Bản cũ mặc định 50 dòng/trang.
  protected readonly defaultPageSize = 50;

  // Bộ lọc - bản cũ mặc định từ hôm qua đến hôm nay.
  protected readonly keyword = signal('');
  protected readonly selectedDeptCodes = signal<string[]>([]);
  protected readonly startDate = signal<Date | null>(addDays(new Date(), -1));
  protected readonly endDate = signal<Date | null>(new Date());
  protected readonly postFamilies = signal<string[]>([]);
  protected readonly shiftNo = signal<string | null>(null);
  protected readonly empTypeCode = signal<string | null>(null);
  protected readonly empOffice = signal<string | null>(null);
  protected readonly itemNos = signal<string[]>([]);

  protected readonly deptTreeNodes = signal<NzTreeNodeOptions[]>([]);
  protected readonly postFamilyOptions = signal<SyCodeOption[]>([]);
  protected readonly shiftOptions = signal<ShiftOption[]>([]);
  protected readonly empTypeOptions = signal<SyCodeOption[]>([]);
  protected readonly empOfficeOptions = signal<SyCodeOption[]>([]);
  protected readonly itemOptions = signal<ItemOption[]>([]);

  protected readonly rows = signal<CoordApplyAttendanceRow[]>([]);
  protected readonly loading = signal(false);
  protected readonly quickFilter = signal('');

  /** Lọc nhanh trên toàn bộ cột như ô "search" của DataTables cũ. */
  protected readonly filteredRows = computed(() => {
    const kw = this.quickFilter().trim().toLowerCase();
    const list = this.rows();
    if (!kw) return list;
    return list.filter((r) => this.rowCells(r).some((c) => c.toLowerCase().includes(kw)));
  });

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    const [depts, postFamilies, shifts, empTypes, empOffices, items] = await Promise.all([
      this.deptService.getAuthorizedDepartments().catch(() => []),
      this.deptService.getCodeList(POST_FAMILY_PARENT_CODE).catch(() => []),
      this.shiftService.getShiftOptions().catch(() => []),
      this.deptService.getCodeList(EMP_TYPE_PARENT_CODE).catch(() => []),
      this.deptService.getCodeList(EMP_OFFICE_PARENT_CODE).catch(() => []),
      this.itemService.getItemOptions('attendance').catch(() => []),
    ]);
    this.deptTreeNodes.set(buildDeptTree(depts));
    this.postFamilyOptions.set(postFamilies);
    this.shiftOptions.set(shifts);
    this.empTypeOptions.set(empTypes);
    this.empOfficeOptions.set(empOffices);
    this.itemOptions.set(items);
    // Bản cũ mở trang là hiển thị dữ liệu ngay (lần đầu chỉ lấy ngày hôm qua).
    await this.loadData({ ...this.buildFilter(), endDate: this.toApiDate(this.startDate()) });
  }

  protected codeLabel(opt: SyCodeOption): string {
    return opt.nameVi || opt.codeName || opt.codeNo;
  }

  protected shiftLabel(opt: ShiftOption): string {
    return opt.nameVi || opt.shiftNo || '';
  }

  protected shiftDisplay(r: CoordApplyAttendanceRow): string {
    return `${r.shiftName ?? ''} (${r.shiftTime ?? ''})`;
  }

  protected quantityDisplay(r: CoordApplyAttendanceRow): string {
    return `${r.quantity ?? ''} ${r.unit ?? ''}`.trim();
  }

  private toApiDate(value: Date | null): string | undefined {
    return value ? formatDate(value, 'yyyy/MM/dd', 'en-US') : undefined;
  }

  private buildFilter(): CoordApplyAttendanceFilter {
    return {
      keyword: this.keyword().trim() || undefined,
      deptNos: this.selectedDeptCodes().join(',') || undefined,
      startDate: this.toApiDate(this.startDate()),
      endDate: this.toApiDate(this.endDate()),
      postFamilies: this.postFamilies().join(',') || undefined,
      shiftNo: this.shiftNo() || undefined,
      empTypeCode: this.empTypeCode() || undefined,
      empOffice: this.empOffice() || undefined,
      itemNos: this.itemNos().join(',') || undefined,
    };
  }

  async search(): Promise<void> {
    await this.loadData(this.buildFilter());
  }

  private async loadData(filter: CoordApplyAttendanceFilter): Promise<void> {
    this.loading.set(true);
    try {
      this.rows.set(await this.service.getList(filter));
    } catch {
      this.rows.set([]);
      this.message.error(this.i18n.t('common.error', 'Lỗi'));
    } finally {
      this.loading.set(false);
    }
  }

  private rowCells(r: CoordApplyAttendanceRow): string[] {
    return [
      r.empId ?? '',
      r.localName ?? '',
      r.deptName ?? '',
      r.postGradeName ?? '',
      this.shiftDisplay(r),
      r.itemName ?? '',
      this.quantityDisplay(r),
      r.arDateStr ?? '',
      r.fromDate ?? '',
      r.toTime ?? '',
      r.nightWorkHours ?? '',
    ];
  }

  exportExcel(): void {
    const t = (k: string, f: string) => this.i18n.t(k, f);
    const header = [
      'NO',
      t('org.title.EMPID', 'Mã nhân viên'),
      t('org.title.LOCAL_NAME', 'Họ tên'),
      t('ess.infoApply.DEPT_NAME', 'Phòng ban'),
      t('ess.infoApply.Rank', 'Chức vụ'),
      t('hr.viewPersonalInfo.title.banzu', 'Ca'),
      t('ess.infoApply.attendState', 'Phân loại'),
      t('ess.infoApply.attendance_time', 'Thời lượng'),
      t('org.title.DATE', 'Thời gian'),
      t('ess.infoApply.title.startTime', 'Thời gian bắt đầu'),
      t('ess.infoApply.end_time', 'Thời gian kết thúc'),
      t('pa.payStub.NIGHT_WORK_HOURS', 'Số giờ làm đêm'),
    ];
    const data = this.filteredRows().map((r, i) => [i + 1, ...this.rowCells(r)]);
    const ws = XLSX.utils.aoa_to_sheet([header, ...data]);
    ws['!cols'] = [6, 12, 22, 28, 16, 26, 18, 12, 12, 18, 18, 12].map((wch) => ({ wch }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
    XLSX.writeFile(wb, `CoordApplyAttendance_${formatDate(new Date(), 'yyyyMMddHHmmss', 'en-US')}.xlsx`);
  }
}
