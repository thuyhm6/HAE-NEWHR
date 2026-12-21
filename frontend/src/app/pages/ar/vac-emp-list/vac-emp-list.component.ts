import { CommonModule, formatDate } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzTreeNodeOptions } from 'ng-zorro-antd/core/tree';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import * as XLSX from 'xlsx';

import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../../core/config/table-pagination.config';
import { I18nService } from '../../../i18n/i18n.service';
import { ArPersonalListService, SyCodeOption } from '../../ess/ar-personal-list/ar-personal-list.service';
import { buildDeptTree } from '../../hrm/contract/contract-info.util';
import { PaPayScheduleRow, PaPayScheduleService } from '../../pa/pa-pay-schedule/pa-pay-schedule.service';
import { POST_GRADE_PARENT_CODES } from '../attendance-emp-special/attendance-emp-special.service';
import { EMP_OFFICE_PARENT_CODE, VacEmpFilter, VacEmpListService, VacEmpRow, VacEmpSaveItem } from './vac-emp-list.service';
import { EmpSearchInputComponent } from '../../../shared/emp-search-input/emp-search-input.component';
import { DeptTreeSelectComponent } from '../../../shared/dept-tree-select/dept-tree-select.component';
import { QuickFilterComponent } from '../../../shared/quick-filter/quick-filter.component';
import { quickFilterRows } from '../../../shared/ess-list-utils';

/** Giá trị đang sửa của 1 dòng (Phép đặc biệt / Ghi chú). */
interface RowEdit {
  addVac: string;
  remark: string;
}

function num(v: string | number | undefined | null): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

/** Làm tròn hiển thị (tránh 0.30000000000000004). */
function fmt(n: number): string {
  return String(Math.round(n * 100) / 100);
}

/**
 * Quản lý sử dụng phép năm - port từ JSP WEB-INF/view/ar/attendanceSettings/viewVacEmpList.jsp
 * (CompanyCalendarCtroller#viewVacEmpList) dự án cũ.
 * Bộ lọc: Mã NV-Họ tên / Năm / Phòng ban (+ gồm cấp dưới) / Trạng thái làm việc / Chức vụ.
 * Thanh công cụ: Thanh toán phép năm (executeVacClear) / Tra cứu / Lưu (saveEmpVacInfo) / Xuất Excel.
 * Cột "Phép đặc biệt" và "Ghi chú" sửa trực tiếp trên bảng như bản cũ (jEditable).
 */
@Component({
  selector: 'app-vac-emp-list',
  standalone: true,
  imports: [
    QuickFilterComponent,
    EmpSearchInputComponent,
    CommonModule,
    FormsModule,
    NzButtonModule,
    NzCardModule,
    NzFormModule,
    NzGridModule,
    NzIconModule,
    NzInputModule,
    NzModalModule,
    NzSelectModule,
    NzTableModule,
    DeptTreeSelectComponent,
  ],
  templateUrl: './vac-emp-list.component.html',
  styleUrl: './vac-emp-list.component.scss',
})
export class VacEmpListComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;
  protected readonly months = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  protected readonly monthKeys = [
    ['hrm.empinfo.January', 'Tháng 1'],
    ['hrm.empinfo.February', 'Tháng 2'],
    ['hrm.empinfo.March', 'Tháng 3'],
    ['hrm.empinfo.April', 'Tháng 4'],
    ['hrm.empinfo.May', 'Tháng 5'],
    ['hrm.empinfo.June', 'Tháng 6'],
    ['hrm.empinfo.July', 'Tháng 7'],
    ['hrm.empinfo.August', 'Tháng 8'],
    ['hrm.empinfo.September', 'Tháng 9'],
    ['hrm.empinfo.October', 'Tháng 10'],
    ['hrm.empinfo.November', 'Tháng 11'],
    ['hrm.empinfo.December', 'Tháng 12'],
  ];

  private readonly service = inject(VacEmpListService);
  private readonly commonService = inject(ArPersonalListService);
  private readonly payScheduleService = inject(PaPayScheduleService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  protected readonly i18n = inject(I18nService);

  private readonly currentYear = new Date().getFullYear();
  /** Danh sách năm (ait:date yearPlus=10 của JSP cũ) */
  protected readonly yearOptions = Array.from({ length: 12 }, (_, i) => String(this.currentYear + 1 - i));

  // Bộ lọc
  protected readonly keyword = signal('');
  protected readonly year = signal(String(this.currentYear));
  protected readonly deptNo = signal<string | null>(null);
  protected readonly empOffice = signal<string | null>(null);
  protected readonly postGradeNo = signal<string | null>(null);

  protected readonly deptTreeNodes = signal<NzTreeNodeOptions[]>([]);
  protected readonly empOfficeOptions = signal<SyCodeOption[]>([]);
  protected readonly postGradeOptions = signal<SyCodeOption[]>([]);

  // Danh sách + dữ liệu đang sửa (theo VACATION_NO)
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly rows = signal<VacEmpRow[]>([]);

  /** Lọc nhanh trên dữ liệu đã tải. */
  protected readonly quickFilter = signal('');
  protected readonly filteredRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));
  protected readonly edits = signal<Record<string, RowEdit>>({});
  protected readonly modifiedCount = computed(() => Object.keys(this.edits()).length);

  // Modal thanh toán phép năm
  protected readonly clearVisible = signal(false);
  protected readonly clearing = signal(false);
  protected readonly payScheduleOptions = signal<PaPayScheduleRow[]>([]);
  protected readonly payScheduleNo = signal<string | null>(null);

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    const [depts, empOffices, ...grades] = await Promise.all([
      this.commonService.getAuthorizedDepartments().catch(() => []),
      this.commonService.getCodeList(EMP_OFFICE_PARENT_CODE).catch(() => []),
      ...POST_GRADE_PARENT_CODES.map((c) => this.commonService.getCodeList(c).catch(() => [])),
    ]);
    this.deptTreeNodes.set(buildDeptTree(depts));
    this.empOfficeOptions.set(empOffices);
    this.postGradeOptions.set(grades.flat());
    // JSP cũ: lần đầu mở chỉ hiển thị bộ lọc (năm hiện tại), bấm Tra cứu mới tải dữ liệu.
  }

  codeLabel(opt: SyCodeOption): string {
    return opt.codeName || opt.nameVi || opt.codeNo;
  }

  private buildFilter(): VacEmpFilter {
    return {
      keyword: this.keyword().trim() || undefined,
      vacId: this.year(),
      deptNo: this.deptNo() ?? undefined,
      empOffice: this.empOffice() ?? undefined,
      postGradeNo: this.postGradeNo() ?? undefined,
    };
  }

  async search(): Promise<void> {
    this.loading.set(true);
    try {
      this.rows.set(await this.service.getList(this.buildFilter()));
      this.edits.set({});
    } catch {
      this.rows.set([]);
      this.message.error(this.i18n.t('common.loadFail', 'Tải dữ liệu thất bại!'));
    } finally {
      this.loading.set(false);
    }
  }

  // ── Sửa trực tiếp ───────────────────────────────────────────────────────
  addVacOf(row: VacEmpRow): string {
    const e = row.vacationNo ? this.edits()[row.vacationNo] : undefined;
    return e ? e.addVac : (row.addVac ?? '0');
  }

  remarkOf(row: VacEmpRow): string {
    const e = row.vacationNo ? this.edits()[row.vacationNo] : undefined;
    return e ? e.remark : (row.remark ?? '');
  }

  onEdit(row: VacEmpRow, field: keyof RowEdit, value: string): void {
    if (!row.vacationNo) return;
    const current: RowEdit = { addVac: this.addVacOf(row), remark: this.remarkOf(row) };
    this.edits.update((m) => ({ ...m, [row.vacationNo!]: { ...current, [field]: value ?? '' } }));
  }

  isModified(row: VacEmpRow): boolean {
    return !!row.vacationNo && !!this.edits()[row.vacationNo];
  }

  /** Tổng phép = Phép sinh ra + Phép năm trước còn lại + Phép đặc biệt */
  totalVac(row: VacEmpRow): string {
    return fmt(num(row.totVacCnt) + num(row.lastYearVac) + num(this.addVacOf(row)));
  }

  /** Phép đã nghỉ = USE_VAC + USE_VAC_CNT */
  usedVac(row: VacEmpRow): string {
    return fmt(num(row.useVac) + num(row.useVacCnt));
  }

  /** Còn lại = năm trước + sinh ra + đặc biệt - đã nghỉ - đang duyệt - USE_VAC_CNT */
  remainVac(row: VacEmpRow): string {
    return fmt(
      num(row.lastYearVac) + num(row.totVacCnt) + num(this.addVacOf(row)) - num(row.useVac) - num(row.affirmUseVac) - num(row.useVacCnt),
    );
  }

  monthUse(row: VacEmpRow, m: number): string | undefined {
    return (row as Record<string, string | undefined>)[`useVac${m}`];
  }

  /** "Lưu" - chỉ gửi các dòng đã sửa như JSP cũ (modifyFlag). */
  save(): void {
    const edits = this.edits();
    const items: VacEmpSaveItem[] = Object.keys(edits).map((vacationNo) => ({
      vacationNo,
      addVac: String(edits[vacationNo].addVac ?? '').trim(),
      remark: edits[vacationNo].remark ?? '',
    }));
    if (!items.length) {
      this.message.info(this.i18n.t('ess.message.NO_NEED_TO_SAVE_DATA', 'Không có dữ liệu cần lưu.'));
      return;
    }
    if (items.some((i) => i.addVac !== '' && !Number.isFinite(Number(i.addVac)))) {
      this.message.warning(this.i18n.t('ar.viewVacEmpList.msg.addVacInvalid', 'Phép đặc biệt phải là số.'));
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('ess.message.confirm_sava', 'Bạn có chắc chắn muốn lưu?'),
      nzOnOk: async () => {
        this.saving.set(true);
        try {
          const res = await this.service.save(items);
          if (res.success) {
            this.message.success(this.i18n.t(res.messageKey || 'alert.message.add_success', 'Lưu thành công!'));
            await this.search();
          } else {
            this.message.error(res.messageKey ? this.i18n.t(res.messageKey, res.message || 'Lưu thất bại!') : res.message || 'Lưu thất bại!');
          }
        } catch {
          this.message.error(this.i18n.t('alert.message.add_fail', 'Lưu thất bại!'));
        } finally {
          this.saving.set(false);
        }
      },
    });
  }

  // ── Thanh toán phép năm ─────────────────────────────────────────────────
  async openClear(): Promise<void> {
    const now = new Date();
    if (this.year() !== String(now.getFullYear())) {
      this.message.error(this.i18n.t('alert.message.QINGXUANZEDANGQIANNIAN.b', 'Vui lòng chọn năm hiện tại để thanh toán phép năm!'));
      return;
    }
    if (now.getMonth() + 1 > 2) {
      this.message.error(this.i18n.t('alert.message.QINGSUANZHINENGZAIYIERYUEFEN.b', 'Chỉ được thanh toán phép năm trước trong tháng 1, 2!'));
      return;
    }
    this.payScheduleNo.set(null);
    this.clearVisible.set(true);
    try {
      // Kế hoạch trả lương trong khoảng năm trước ~ năm sau (getPayScheduleAllList của bản cũ)
      const from = formatDate(new Date(now.getFullYear() - 1, 0, 1), 'yyyy-MM-dd', 'en-US');
      const to = formatDate(new Date(now.getFullYear() + 1, 11, 31), 'yyyy-MM-dd', 'en-US');
      this.payScheduleOptions.set(await this.payScheduleService.getList(from, to, null));
    } catch {
      this.payScheduleOptions.set([]);
    }
  }

  payScheduleLabel(p: PaPayScheduleRow): string {
    return `${p.payDate ?? ''} ${p.salaryDistinName ?? ''}`.trim();
  }

  async executeClear(): Promise<void> {
    const no = this.payScheduleNo();
    if (!no) {
      this.message.warning(this.i18n.t('ar.viewVacClearInfo.QINGXUANZEZHIFUJIHUA.b', 'Vui lòng chọn kế hoạch trả lương!'));
      return;
    }
    this.clearing.set(true);
    try {
      const res = await this.service.clear(this.year(), no);
      if (res.success) {
        this.message.success(this.i18n.t('pa.salary.canShu.caozuo_success', 'Thực hiện thành công!'));
        this.clearVisible.set(false);
        await this.search();
      } else {
        this.message.error(res.messageKey ? this.i18n.t(res.messageKey, res.message || 'Thực hiện thất bại!') : res.message || 'Thực hiện thất bại!');
      }
    } catch {
      this.message.error(this.i18n.t('pa.salary.canShu.caozuo_fail', 'Thực hiện thất bại!'));
    } finally {
      this.clearing.set(false);
    }
  }

  // ── Xuất Excel ──────────────────────────────────────────────────────────
  exportExcel(): void {
    const rows = this.rows();
    if (!rows.length) {
      this.message.warning(this.i18n.t('vapl.msg.noDataExport', 'Không có dữ liệu để xuất.'));
      return;
    }
    const deptLabel = this.i18n.t('ess.infoApply.DEPT_NAME', 'Phòng ban');
    const header: string[] = [
      'No.',
      this.i18n.t('ess.infoApply.EMP_ID', 'Mã nhân viên'),
      this.i18n.t('ess.infoApply.NAME', 'Họ tên'),
      `${deptLabel} (Team)`,
      deptLabel,
      this.i18n.t('sys.postManage.title.postGrade', 'Chức vụ'),
      this.i18n.t('hrm.empinfo.DATE_STARTED', 'Ngày vào công ty'),
      this.i18n.t('ar.viewVacEmpList.SHANGNIANSHENGYUNIANJIA.b', 'Phép năm trước còn lại'),
      this.i18n.t('ar.viewVacEmpList.SHENGCHENGNIANJIA.b', 'Phép sinh ra'),
      this.i18n.t('ar.viewVacEmpList.TESHUNIANJIA.b', 'Phép đặc biệt'),
      this.i18n.t('liang.ess.infoApply.title.totalAnnualLeave', 'Tổng phép năm'),
      this.i18n.t('ar.viewVacEmpList.YIXIUNIANJIA.b', 'Phép đã nghỉ'),
      this.i18n.t('ar.viewVacEmpList.SHENPIGESHU.b', 'Đang phê duyệt'),
      ...this.monthKeys.map(([k, d]) => this.i18n.t(k, d)),
      this.i18n.t('ess.infoApply.Remainder', 'Còn lại'),
      this.i18n.t('org.title.REMARK', 'Ghi chú'),
    ];
    const data: (string | number)[][] = [header];
    rows.forEach((r, i) =>
      data.push([
        i + 1,
        r.empId ?? '',
        r.localName ?? '',
        r.deptTeam ?? '',
        r.deptName ?? '',
        r.postGradeName ?? '',
        r.dateStarted ?? '',
        r.lastYearVac ?? '',
        r.totVacCnt ?? '',
        this.addVacOf(r),
        this.totalVac(r),
        this.usedVac(r),
        r.affirmUseVac ?? '',
        ...this.months.map((m) => this.monthUse(r, m) ?? ''),
        this.remainVac(r),
        this.remarkOf(r),
      ]),
    );
    const ws = XLSX.utils.aoa_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
    XLSX.writeFile(wb, `VacEmpList_${this.year()}.xlsx`);
  }
}
