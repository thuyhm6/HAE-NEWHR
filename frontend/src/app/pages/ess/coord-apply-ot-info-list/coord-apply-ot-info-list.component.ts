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
import { quickFilterRows, sortByDate, sortByText, weekLabel } from '../../../shared/ess-list-utils';
import { buildDeptTree } from '../../hrm/contract/contract-info.util';
import { ArPersonalListService, SyCodeOption } from '../ar-personal-list/ar-personal-list.service';
import { POST_FAMILY_PARENT_CODE } from '../attendance-ex-for-batch/attendance-ex-for-batch.service';
import {
  CoordApplyOtInfoFilter,
  CoordApplyOtInfoListService,
  CoordApplyOtInfoRow,
  EMP_OFFICE_PARENT_CODE,
  EMP_TYPE_PARENT_CODE,
  OT_TYPE_PARENT_CODE,
} from './coord-apply-ot-info-list.service';
import { EmpSearchInputComponent } from '../../../shared/emp-search-input/emp-search-input.component';
import { DeptTreeSelectComponent } from '../../../shared/dept-tree-select/dept-tree-select.component';

/** Dòng hiển thị: thêm cột tính sẵn (thứ, thời gian làm việc, thời lượng) để lọc nhanh / sắp xếp / xuất Excel. */
interface ViewRow extends CoordApplyOtInfoRow {
  weekName: string;
  workingTime: string;
  quantityText: string;
}

/**
 * Tra cứu tăng ca (nội vụ / trưởng bộ phận) - port từ ess/infoApply/viewCoordApplyOtInfoList.jsp.
 * Bộ lọc giống bản cũ: Mã NV/Họ tên, phòng ban (nhiều), thời gian (mặc định hôm nay), nhóm NV (nhiều),
 * loại tăng ca, ca (theo tên ca), loại NV, trạng thái. Mở trang chưa tải dữ liệu (bản cũ chỉ truy vấn khi
 * bấm Tra cứu). Bảng tải toàn bộ, lọc nhanh + sắp xếp + phân trang 50 dòng phía client như DataTables cũ.
 */
@Component({
  selector: 'app-coord-apply-ot-info-list',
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
  templateUrl: './coord-apply-ot-info-list.component.html',
  styleUrl: './coord-apply-ot-info-list.component.scss',
})
export class CoordApplyOtInfoListComponent implements OnInit {
  private readonly service = inject(CoordApplyOtInfoListService);
  private readonly codeService = inject(ArPersonalListService);
  private readonly message = inject(NzMessageService);
  protected readonly i18n = inject(I18nService);

  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  // Bản cũ mặc định 50 dòng/trang.
  protected readonly defaultPageSize = 50;

  // Bộ lọc - bản cũ mặc định từ hôm nay đến hôm nay.
  protected readonly keyword = signal('');
  protected readonly selectedDeptCodes = signal<string[]>([]);
  protected readonly startDate = signal<Date | null>(new Date());
  protected readonly endDate = signal<Date | null>(new Date());
  protected readonly postFamilies = signal<string[]>([]);
  protected readonly otTypeCode = signal<string | null>(null);
  protected readonly shiftName = signal<string | null>(null);
  protected readonly empTypeCode = signal<string | null>(null);
  protected readonly empOffice = signal<string | null>(null);

  protected readonly deptTreeNodes = signal<NzTreeNodeOptions[]>([]);
  protected readonly postFamilyOptions = signal<SyCodeOption[]>([]);
  protected readonly otTypeOptions = signal<SyCodeOption[]>([]);
  protected readonly shiftNameOptions = signal<string[]>([]);
  protected readonly empTypeOptions = signal<SyCodeOption[]>([]);
  protected readonly empOfficeOptions = signal<SyCodeOption[]>([]);

  protected readonly rows = signal<ViewRow[]>([]);
  protected readonly loading = signal(false);
  protected readonly quickFilter = signal('');

  /** Lọc nhanh trên toàn bộ cột như ô "Lọc nhanh" của DataTables cũ. */
  protected readonly filteredRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));

  protected readonly sortText = (key: keyof ViewRow) => sortByText<ViewRow>(key);
  protected readonly sortDate = (key: keyof ViewRow) => sortByDate<ViewRow>(key);
  protected readonly sortQuantity = (a: ViewRow, b: ViewRow) => Number(a.quantity ?? 0) - Number(b.quantity ?? 0);

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    const [depts, postFamilies, otTypes, shiftNames, empTypes, empOffices] = await Promise.all([
      this.codeService.getAuthorizedDepartments().catch(() => []),
      this.codeService.getCodeList(POST_FAMILY_PARENT_CODE).catch(() => []),
      this.codeService.getCodeList(OT_TYPE_PARENT_CODE).catch(() => []),
      this.service.getShiftNames().catch(() => []),
      this.codeService.getCodeList(EMP_TYPE_PARENT_CODE).catch(() => []),
      this.codeService.getCodeList(EMP_OFFICE_PARENT_CODE).catch(() => []),
    ]);
    this.deptTreeNodes.set(buildDeptTree(depts));
    this.postFamilyOptions.set(postFamilies);
    this.otTypeOptions.set(otTypes);
    this.shiftNameOptions.set(shiftNames.filter((n) => !!n));
    this.empTypeOptions.set(empTypes);
    this.empOfficeOptions.set(empOffices);
  }

  protected codeLabel(opt: SyCodeOption): string {
    return opt.nameVi || opt.codeName || opt.codeNo;
  }

  private toApiDate(value: Date | null): string | undefined {
    return value ? formatDate(value, 'yyyy/MM/dd', 'en-US') : undefined;
  }

  private buildFilter(): CoordApplyOtInfoFilter {
    return {
      keyword: this.keyword().trim() || undefined,
      deptNos: this.selectedDeptCodes().join(',') || undefined,
      startDate: this.toApiDate(this.startDate()),
      endDate: this.toApiDate(this.endDate()),
      postFamilies: this.postFamilies().join(',') || undefined,
      otTypeCode: this.otTypeCode() || undefined,
      shiftName: this.shiftName() || undefined,
      empTypeCode: this.empTypeCode() || undefined,
      empOffice: this.empOffice() || undefined,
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

  private toViewRow(r: CoordApplyOtInfoRow): ViewRow {
    const hourUnit = this.i18n.t('ar.viewitemparameter.title.xiaoshi', 'Tiếng');
    return {
      ...r,
      weekName: weekLabel(this.i18n, r.iweek),
      workingTime: `${r.shiftStartTime ?? ''}-${r.shiftEndTime ?? ''}`,
      quantityText: r.quantity != null && r.quantity !== '' ? `${this.formatNumber(r.quantity)} ${hourUnit}` : '',
    };
  }

  /** Oracle trả ".5" -> "0.5". */
  private formatNumber(v: string): string {
    const s = String(v);
    return s.startsWith('.') ? `0${s}` : s;
  }

  private rowCells(r: ViewRow): (string | number)[] {
    return [
      r.empId ?? '',
      r.localName ?? '',
      r.deptName ?? '',
      r.postGradeName ?? '',
      r.arDateStr ?? '',
      r.weekName,
      r.shiftName ?? '',
      r.workingTime,
      r.indoorTime ?? '',
      r.outdoorTime ?? '',
      r.fromDate ?? '',
      r.toTime ?? '',
      r.itemName ?? '',
      r.quantityText,
    ];
  }

  /** Xuất Excel (.xlsx) toàn bộ dòng đang lọc - cùng cột với bảng trên màn hình. */
  exportExcel(): void {
    const t = (k: string, f: string) => this.i18n.t(k, f);
    const otTitle = t('ess.attendance.ot', 'Tăng ca');
    const header = [
      'NO',
      t('ess.infoApply.EMPID', 'Mã nhân viên'),
      t('ess.infoApply.NAME', 'Họ tên'),
      t('ess.infoApply.DEPT_NAME', 'Phòng ban'),
      t('ess.infoApply.Rank', 'Chức vụ'),
      t('ess.infoApply.date', 'Ngày'),
      t('ess.infoApply.week', 'Thứ'),
      t('hr.viewPersonalInfo.title.banzu', 'Ca'),
      t('ess.infoApply.working_hours', 'Thời gian làm việc'),
      `${otTitle} - ${t('ar.viewarcardrecord.title.jinmen', 'Vào')}`,
      `${otTitle} - ${t('ar.viewarcardrecord.title.chumen', 'Ra')}`,
      `${otTitle} - ${t('ess.infoApply.title.startTime', 'Thời gian bắt đầu')}`,
      `${otTitle} - ${t('ess.infoApply.end_time', 'Thời gian kết thúc')}`,
      `${otTitle} - ${t('ess.infoApply.overtime_type', 'Tăng ca')}`,
      `${otTitle} - ${t('ess.infoApply.overtime_hours', 'Thời lượng')}`,
    ];
    const data = this.filteredRows().map((r, i) => [i + 1, ...this.rowCells(r)]);
    const ws = XLSX.utils.aoa_to_sheet([header, ...data]);
    ws['!cols'] = [6, 12, 22, 28, 14, 12, 10, 14, 14, 10, 10, 18, 18, 22, 12].map((wch) => ({ wch }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
    XLSX.writeFile(wb, `CoordApplyOtInfo_${formatDate(new Date(), 'yyyyMMddHHmmss', 'en-US')}.xlsx`);
  }
}
