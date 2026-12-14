import { CommonModule, formatDate } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzTreeNodeOptions } from 'ng-zorro-antd/core/tree';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule, NzTableQueryParams } from 'ng-zorro-antd/table';
import { NzTreeSelectModule } from 'ng-zorro-antd/tree-select';
import * as XLSX from 'xlsx';

import { TABLE_PAGE_SIZE_OPTIONS } from '../../../core/config/table-pagination.config';
import { I18nService } from '../../../i18n/i18n.service';
import { ArPersonalListService, SyCodeOption } from '../../ess/ar-personal-list/ar-personal-list.service';
import { EmployeeSearchResult, SstOtApplyService } from '../../ess/sst-ot-apply/sst-ot-apply.service';
import { buildDeptTree } from '../../hrm/contract/contract-info.util';
import { POST_GRADE_PARENT_CODES } from '../attendance-emp-special/attendance-emp-special.service';
import { CardRecordService } from '../card-record/card-record.service';
import { CardRecordDayFilter, CardRecordDayRow, CardRecordDayService, GROUP_PARENT_CODE, ShiftOption } from './card-record-day.service';

function today(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

/**
 * Tra cứu quẹt thẻ theo ngày (giờ vào/ra, thiếu thẻ, đổi ca) - port từ JSP
 * WEB-INF/view/ar/attendanceMintenance/viewArCardRecordDay.jsp (ArCardRecordCtroller#viewArCardRecordDay) dự án cũ.
 * Bộ lọc: Mã NV-Họ tên (kèm tìm NV) / Phòng ban / Chức vụ / Thời gian / Group + Ca / Trạng thái thiếu thẻ.
 * Thanh công cụ: Đọc dữ liệu quẹt thẻ (insertMacRecordListLGE) / Tra cứu / Xuất Excel (toàn bộ dữ liệu).
 */
@Component({
  selector: 'app-card-record-day',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NzButtonModule,
    NzCardModule,
    NzDatePickerModule,
    NzFormModule,
    NzGridModule,
    NzIconModule,
    NzInputModule,
    NzModalModule,
    NzSelectModule,
    NzTableModule,
    NzTreeSelectModule,
  ],
  templateUrl: './card-record-day.component.html',
  styleUrl: './card-record-day.component.scss',
})
export class CardRecordDayComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;

  private readonly service = inject(CardRecordDayService);
  private readonly cardRecordService = inject(CardRecordService);
  private readonly commonService = inject(ArPersonalListService);
  private readonly empService = inject(SstOtApplyService);
  private readonly message = inject(NzMessageService);
  protected readonly i18n = inject(I18nService);

  // Bộ lọc
  protected readonly keyword = signal('');
  protected readonly personInfo = signal('');
  protected readonly deptNo = signal<string | null>(null);
  protected readonly postGradeNo = signal<string | null>(null);
  protected readonly fromDate = signal<Date | null>(today());
  protected readonly toDate = signal<Date | null>(today());
  protected readonly groupNo = signal<string | null>(null);
  protected readonly shiftNo = signal<string | null>(null);
  protected readonly cardFlag = signal<string>('');

  protected readonly deptTreeNodes = signal<NzTreeNodeOptions[]>([]);
  protected readonly postGradeOptions = signal<SyCodeOption[]>([]);
  protected readonly groupOptions = signal<SyCodeOption[]>([]);
  protected readonly shiftOptions = signal<ShiftOption[]>([]);

  // Danh sách
  protected readonly loading = signal(false);
  protected readonly importing = signal(false);
  protected readonly exporting = signal(false);
  protected readonly rows = signal<CardRecordDayRow[]>([]);
  protected readonly total = signal(0);
  protected readonly pageIndex = signal(1);
  protected readonly pageSize = signal(50);
  private drawCounter = 0;

  // Tìm nhân viên (btnLook của JSP)
  protected readonly pickerVisible = signal(false);
  protected readonly pickerResults = signal<EmployeeSearchResult[]>([]);
  protected readonly pickerSearching = signal(false);
  private pickerTimer: ReturnType<typeof setTimeout> | undefined;

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    const [depts, groups, shifts, ...grades] = await Promise.all([
      this.commonService.getAuthorizedDepartments().catch(() => []),
      this.commonService.getCodeList(GROUP_PARENT_CODE).catch(() => []),
      this.service.getShiftOptions().catch(() => [] as ShiftOption[]),
      ...POST_GRADE_PARENT_CODES.map((c) => this.commonService.getCodeList(c).catch(() => [])),
    ]);
    this.deptTreeNodes.set(buildDeptTree(depts));
    this.groupOptions.set(groups);
    this.shiftOptions.set(shifts);
    this.postGradeOptions.set(grades.flat());
    await this.loadPage();
  }

  codeLabel(opt: SyCodeOption): string {
    return opt.codeName || opt.nameVi || opt.codeNo;
  }

  private buildFilter(): CardRecordDayFilter {
    return {
      keyword: this.keyword().trim() || undefined,
      deptNo: this.deptNo() ?? undefined,
      postGradeNo: this.postGradeNo() ?? undefined,
      fromDate: toApiDate(this.fromDate()),
      toDate: toApiDate(this.toDate()),
      groupNo: this.groupNo() ?? undefined,
      shiftNoFilter: this.shiftNo() ?? undefined,
      cardFlag: this.cardFlag() || undefined,
    };
  }

  async search(): Promise<void> {
    this.pageIndex.set(1);
    await this.loadPage();
  }

  async onQueryParamsChange(params: NzTableQueryParams): Promise<void> {
    if (params.pageIndex === this.pageIndex() && params.pageSize === this.pageSize()) {
      return;
    }
    this.pageIndex.set(params.pageIndex);
    this.pageSize.set(params.pageSize);
    await this.loadPage();
  }

  private async loadPage(): Promise<void> {
    this.loading.set(true);
    try {
      const start = (this.pageIndex() - 1) * this.pageSize();
      const res = await this.service.getPageList(this.buildFilter(), ++this.drawCounter, start, this.pageSize());
      this.rows.set(res.data ?? []);
      this.total.set(res.recordsTotal ?? 0);
    } catch {
      this.message.error(this.i18n.t('common.loadFail', 'Tải dữ liệu thất bại!'));
    } finally {
      this.loading.set(false);
    }
  }

  /** Ghi chú = nội dung nghỉ phép + loại NV đặc biệt (JSP: LEAVE_CONTENT + REMAX). */
  remark(row: CardRecordDayRow): string {
    return [row.leaveContent, row.remax].filter((x) => !!x).join('  ');
  }

  shiftLabel(row: CardRecordDayRow): string {
    return row.shiftTime ? `${row.shiftName ?? ''} (${row.shiftTime})` : (row.shiftName ?? '');
  }

  /** "Đọc dữ liệu quẹt thẻ" - insertMacRecordDayList của JSP (đọc máy chấm công trong khoảng thời gian). */
  async importFromDevice(): Promise<void> {
    const from = toApiDate(this.fromDate());
    const to = toApiDate(this.toDate());
    if (!from || !to) {
      this.message.warning(this.i18n.t('acr.imp.msg.dateRequired', 'Vui lòng nhập khoảng thời gian cần đọc dữ liệu.'));
      return;
    }
    this.importing.set(true);
    try {
      const res = await this.cardRecordService.importFromDevice(from, to);
      if (res.success) {
        this.message.success(res.message || this.i18n.t('pa.salary.canShu.caozuo_success', 'Thực hiện thành công!'));
        await this.search();
      } else {
        this.message.error(res.message || this.i18n.t('pa.salary.canShu.caozuo_fail', 'Thực hiện thất bại!'));
      }
    } catch {
      this.message.error(this.i18n.t('acr.imp.msg.connectError', 'Lỗi kết nối máy chủ, vui lòng thử lại.'));
    } finally {
      this.importing.set(false);
    }
  }

  async exportExcel(): Promise<void> {
    this.exporting.set(true);
    try {
      const list = await this.service.getExportList(this.buildFilter());
      if (!list.length) {
        this.message.warning(this.i18n.t('vapl.msg.noDataExport', 'Không có dữ liệu để xuất.'));
        return;
      }
      const header = [
        'No.',
        this.i18n.t('public.title.empId', 'Mã nhân viên'),
        this.i18n.t('public.title.name', 'Họ tên'),
        this.i18n.t('public.title.deptName', 'Phòng ban'),
        this.i18n.t('ess.infoApply.Rank', 'Chức vụ'),
        this.i18n.t('ess.infoApply.attendance_date', 'Ngày công'),
        this.i18n.t('ar.viewArCardRecordDay.JINMENRIQI.b', 'Ngày vào'),
        this.i18n.t('ess.infoApply.in_door_time', 'Thời gian vào'),
        this.i18n.t('ar.viewArCardRecordDay.CHUMENRIQI.b', 'Ngày ra'),
        this.i18n.t('ess.infoApply.out_door_time', 'Thời gian ra'),
        this.i18n.t('ar.viewarcardrecord.title.beizhu', 'Ghi chú'),
        'Group',
        this.i18n.t('ar.viewArBaseEmpInfoList.BANZULEIXING.b', 'Ca làm'),
        `${this.i18n.t('org.title.UPDATED_IP', 'Người thay đổi')} ${this.i18n.t('ar.viewArBaseEmpInfoList.BANZULEIXING.b', 'Ca làm')}`,
      ];
      const data: (string | number)[][] = [header];
      list.forEach((r, i) =>
        data.push([
          i + 1,
          r.empId ?? '',
          r.localName ?? '',
          r.deptName ?? '',
          r.postGradeNoName ?? '',
          r.arDateStr ?? '',
          r.inDay ?? '',
          r.inTime ?? '',
          r.outDay ?? '',
          r.outTime ?? '',
          this.remark(r),
          r.groupName ?? '',
          this.shiftLabel(r),
          r.changeShiftPerson ?? '',
        ]),
      );
      const ws = XLSX.utils.aoa_to_sheet(data);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
      XLSX.writeFile(wb, 'ArCardRecordDay.xlsx');
    } catch {
      this.message.error(this.i18n.t('common.loadFail', 'Tải dữ liệu thất bại!'));
    } finally {
      this.exporting.set(false);
    }
  }

  // ── Tìm nhân viên ───────────────────────────────────────────────────────
  openPicker(): void {
    this.pickerResults.set([]);
    this.pickerVisible.set(true);
  }

  onPickerSearch(keyword: string): void {
    if (this.pickerTimer) clearTimeout(this.pickerTimer);
    const kw = keyword.trim();
    if (!kw) return;
    this.pickerTimer = setTimeout(async () => {
      this.pickerSearching.set(true);
      try {
        this.pickerResults.set(await this.empService.searchEmployees(kw));
      } catch {
        this.pickerResults.set([]);
      } finally {
        this.pickerSearching.set(false);
      }
    }, 300);
  }

  onPickerSelected(personId: string | null): void {
    const emp = this.pickerResults().find((e) => e.personId === personId);
    if (!emp) return;
    // Lọc theo mã NV (backend LIKE theo EMPID / LOCAL_NAME) - hiển thị thông tin NV như JSP cũ.
    this.keyword.set(emp.empId ?? '');
    this.personInfo.set([emp.localName, emp.empId, emp.positionName, emp.deptName].filter((x) => !!x).join(' / '));
    this.pickerVisible.set(false);
    this.search();
  }

  onKeywordChange(value: string): void {
    this.keyword.set(value);
    this.personInfo.set('');
  }
}

function toApiDate(value: Date | null): string | undefined {
  return value ? formatDate(value, 'yyyy-MM-dd', 'en-US') : undefined;
}
