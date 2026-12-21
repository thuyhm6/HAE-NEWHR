import { CommonModule, formatDate } from '@angular/common';
import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzTreeNodeOptions } from 'ng-zorro-antd/core/tree';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import * as XLSX from 'xlsx';

import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../../core/config/table-pagination.config';
import { I18nService } from '../../../i18n/i18n.service';
import { ArPersonalListService } from '../../ess/ar-personal-list/ar-personal-list.service';
import { buildDeptTree } from '../../hrm/contract/contract-info.util';
import { AttendanceSearchFilter, AttendanceSearchRow, weekLabel } from '../attendance-search/attendance-search.service';
import { CardRecordDayService, ShiftOption } from '../card-record-day/card-record-day.service';
import { AttendanceOtSearchService } from './attendance-ot-search.service';
import { EmpSearchInputComponent } from '../../../shared/emp-search-input/emp-search-input.component';
import { DeptTreeSelectComponent } from '../../../shared/dept-tree-select/dept-tree-select.component';
import { QuickFilterComponent } from '../../../shared/quick-filter/quick-filter.component';
import { quickFilterRows } from '../../../shared/ess-list-utils';

function addDays(days: number): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
}

/**
 * Tra cứu tăng ca theo phòng ban được phân quyền - port từ JSP
 * WEB-INF/view/ar/attendanceMintenance/viewSearchApplyOtInfoList.jsp (ArDetailCtroller#viewSearchApplyOtInfoList) dự án cũ.
 * Bộ lọc: Mã NV-Họ tên / Phòng ban (nhiều) / Ngày (mặc định hôm qua ~ hôm nay) / Loại ca / Thời gian tăng ca (>=).
 * Thanh công cụ: Tra cứu / Xuất Excel.
 */
@Component({
  selector: 'app-attendance-ot-search',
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
    NzGridModule,
    NzIconModule,
    NzInputModule,
    NzInputNumberModule,
    NzSelectModule,
    NzTableModule,
    DeptTreeSelectComponent,
  ],
  templateUrl: './attendance-ot-search.component.html',
  styleUrl: './attendance-ot-search.component.scss',
})
export class AttendanceOtSearchComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;

  private readonly service = inject(AttendanceOtSearchService);
  private readonly deptService = inject(ArPersonalListService);
  private readonly shiftService = inject(CardRecordDayService);
  private readonly message = inject(NzMessageService);
  protected readonly i18n = inject(I18nService);

  // Bộ lọc
  protected readonly keyword = signal('');
  protected readonly selectedDeptCodes = signal<string[]>([]);
  protected readonly fromDate = signal<Date | null>(addDays(-1));
  protected readonly toDate = signal<Date | null>(addDays(0));
  protected readonly shiftNo = signal<string | null>(null);
  protected readonly otLength = signal<number | null>(null);

  protected readonly deptTreeNodes = signal<NzTreeNodeOptions[]>([]);
  protected readonly shiftOptions = signal<ShiftOption[]>([]);

  // Danh sách (backend trả toàn bộ, phân trang phía client như JSP cũ)
  protected readonly listLoading = signal(false);
  protected readonly rows = signal<AttendanceSearchRow[]>([]);

  /** Lọc nhanh trên dữ liệu đã tải. */
  protected readonly quickFilter = signal('');
  protected readonly filteredRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    const [depts, shifts] = await Promise.all([
      this.deptService.getAuthorizedDepartments().catch(() => []),
      this.shiftService.getShiftOptions().catch(() => [] as ShiftOption[]),
    ]);
    this.deptTreeNodes.set(buildDeptTree(depts));
    this.shiftOptions.set(shifts);
    // JSP cũ tra cứu ngay khi mở màn hình
    await this.search();
  }

  private buildFilter(): AttendanceSearchFilter {
    const otLength = this.otLength();
    return {
      keyword: this.keyword().trim() || undefined,
      deptNos: this.selectedDeptCodes().join(',') || undefined,
      fromDate: toApiDate(this.fromDate()),
      toDate: toApiDate(this.toDate()),
      shiftNo: this.shiftNo() ?? undefined,
      otLength: otLength !== null && otLength !== undefined ? String(otLength) : undefined,
    };
  }

  async search(): Promise<void> {
    this.listLoading.set(true);
    try {
      this.rows.set(await this.service.getList(this.buildFilter()));
    } catch {
      this.rows.set([]);
      this.message.error(this.i18n.t('common.loadFail', 'Tải dữ liệu thất bại!'));
    } finally {
      this.listLoading.set(false);
    }
  }

  protected weekText(row: AttendanceSearchRow): string {
    return weekLabel((k, d) => this.i18n.t(k, d), row.iWeek);
  }

  /** Giờ làm việc theo ca: SHIFT_START_TIME-SHIFT_END_TIME (giống JSP). */
  protected workingHours(row: AttendanceSearchRow): string {
    return row.shiftStartTime || row.shiftEndTime ? `${row.shiftStartTime ?? ''}-${row.shiftEndTime ?? ''}` : '';
  }

  protected otHours(row: AttendanceSearchRow): string {
    return `${row.quantity ?? ''} ${this.i18n.t('ar.viewsummaryparameteritem.title.hour', 'Giờ')}`;
  }

  /** Xuất Excel toàn bộ dữ liệu đã tra cứu - cột giống bảng JSP cũ. */
  exportExcel(): void {
    const rows = this.rows();
    if (!rows.length) {
      this.message.warning(this.i18n.t('vapl.msg.noDataExport', 'Không có dữ liệu để xuất.'));
      return;
    }
    const data: (string | number)[][] = [
      [
        'NO',
        this.i18n.t('ess.infoApply.EMPID', 'Mã nhân viên'),
        this.i18n.t('org.title.LOCAL_NAME', 'Họ tên'),
        this.i18n.t('ess.infoApply.DEPT_NAME', 'Phòng ban'),
        this.i18n.t('sys.postManage.title.postGrade', 'Chức vụ'),
        this.i18n.t('hr.viewPersonalInfo.title.banzu', 'Ca'),
        this.i18n.t('ess.infoApply.title.overtimeTime', 'Ngày tăng ca'),
        this.i18n.t('ess.infoApply.week', 'Thứ'),
        this.i18n.t('ar.viewArNavigationPage.KAOQIN.b', 'Chấm công'),
        this.i18n.t('ess.infoApply.working_hours', 'Giờ làm việc'),
        this.i18n.t('ar.viewarcardrecord.title.jinmen', 'Vào'),
        this.i18n.t('ar.viewarcardrecord.title.chumen', 'Ra'),
        this.i18n.t('ess.infoApply.title.startTime', 'Thời gian bắt đầu'),
        this.i18n.t('ess.infoApply.title.endTime', 'Thời gian kết thúc'),
        this.i18n.t('ess.infoApply.overtime_hours', 'Thời gian tăng ca'),
      ],
    ];
    rows.forEach((row, idx) =>
      data.push([
        idx + 1,
        row.empId ?? '',
        row.localName ?? '',
        row.deptName ?? '',
        row.postGradeName ?? '',
        row.shiftGroupName ?? '',
        row.arDateStr ?? '',
        this.weekText(row),
        row.itemName ?? '',
        this.workingHours(row),
        row.indoorTime ?? '',
        row.outdoorTime ?? '',
        row.fromTime ?? '',
        row.toTime ?? '',
        this.otHours(row),
      ]),
    );
    const ws = XLSX.utils.aoa_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
    XLSX.writeFile(wb, 'SearchApplyOtInfoList.xlsx');
  }
}

function toApiDate(value: Date | null): string | undefined {
  return value ? formatDate(value, 'yyyy-MM-dd', 'en-US') : undefined;
}
