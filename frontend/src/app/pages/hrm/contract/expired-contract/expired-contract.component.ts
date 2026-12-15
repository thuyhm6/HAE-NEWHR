import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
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
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTreeSelectModule } from 'ng-zorro-antd/tree-select';
import * as XLSX from 'xlsx';

import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../../../core/config/table-pagination.config';
import { I18nService } from '../../../../i18n/i18n.service';
import { ArPersonalListService } from '../../../ess/ar-personal-list/ar-personal-list.service';
import { AttendanceExForBatchService, SyCodeOption } from '../../../ess/attendance-ex-for-batch/attendance-ex-for-batch.service';
import { CONTRACT_TYPE_PARENT_CODE, ContractInfoService, ContractSignItem } from '../contract-info.service';
import {
  ContractEditRow,
  FIXED_TERM_CONTRACT_TYPES,
  autoEndDate,
  buildDeptTree,
  contractLength,
  formatDmy,
  isValidSalary,
  quickFilterMatch,
  toEditRow,
} from '../contract-info.util';
import { EmpSearchInputComponent } from '../../../../shared/emp-search-input/emp-search-input.component';

/** JSP cũ chỉ tự tính ngày kết thúc cho HĐ 1 năm và HĐ 3 năm (HĐ 2 năm bị comment). */
const RENEW_AUTO_END_TYPES = new Set(['14014303', '14015544']);

/**
 * Gia hạn hợp đồng (/hrm/contractInfo/viewExpiredContract) - port lại từ
 * hrm/contractInfo/viewExpiredContract.jsp (dự án Hanwha_HAE cũ).
 * - Danh sách hợp đồng mới nhất sắp hết hạn (mặc định hết hạn trước cuối tháng thứ 3 tính từ tháng này),
 *   lọc phòng ban, mã/tên NV, ngày kết thúc từ/đến, loại hợp đồng.
 * - Sửa trực tiếp trên lưới: loại HĐ (đề xuất theo số lần ký), ngày kết thúc, mã HĐ, ngày ký, lương, ghi chú.
 *   Đổi loại HĐ 1/3 năm tự tính ngày kết thúc = ADD_MONTHS(bắt đầu, n); HĐ không thời hạn xoá ngày kết thúc.
 * - "Ký kết": tạo hợp đồng mới cho các dòng đã tick (số lần = lần hiện tại + 1); "Xuất Excel" (.xlsx).
 */
@Component({
  selector: 'app-expired-contract',
  standalone: true,
  imports: [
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
    NzModalModule,
    NzSelectModule,
    NzTableModule,
    NzTreeSelectModule,
  ],
  templateUrl: './expired-contract.component.html',
  styleUrl: './expired-contract.component.scss',
})
export class ExpiredContractComponent implements OnInit {
  /** Danh sách số dòng/trang dùng chung - core/config/table-pagination.config.ts */
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;

  private readonly service = inject(ContractInfoService);
  private readonly deptService = inject(ArPersonalListService);
  private readonly codeService = inject(AttendanceExForBatchService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  protected readonly i18n = inject(I18nService);

  // ── Bộ lọc ───────────────────────────────────────────────────────────
  protected readonly keyword = signal('');
  protected readonly selectedDeptCodes = signal<string[]>([]);
  protected readonly endDateFrom = signal<Date | null>(null);
  protected readonly endDateTo = signal<Date | null>(null);
  protected readonly contractType = signal<string | null>(null);
  protected readonly deptTreeNodes = signal<NzTreeNodeOptions[]>([]);
  protected readonly contractTypeOptions = signal<SyCodeOption[]>([]);

  // ── Lưới ─────────────────────────────────────────────────────────────
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly rows = signal<ContractEditRow[]>([]);
  protected readonly checkedKeys = signal<Set<string>>(new Set());
  protected readonly quickFilter = signal('');

  protected readonly filteredRows = computed(() => {
    const text = this.quickFilter();
    return this.rows().filter((r) =>
      quickFilterMatch(
        [r.row.totalPeriod, r.row.empId, r.row.localName, r.row.deptName, r.row.postGrade, r.row.rank, r.row.dob, r.row.dateStarted, r.row.contractPeriod, r.row.currentContactName, r.contractId, r.salary, r.remark],
        text,
      ),
    );
  });
  protected readonly allChecked = computed(() => {
    const rows = this.filteredRows();
    return rows.length > 0 && rows.every((r) => this.checkedKeys().has(r.key));
  });
  protected readonly indeterminate = computed(() => this.checkedKeys().size > 0 && !this.allChecked());

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    try {
      const [depts, types] = await Promise.all([
        this.deptService.getAuthorizedDepartments(),
        this.codeService.getCodeList(CONTRACT_TYPE_PARENT_CODE),
      ]);
      this.deptTreeNodes.set(buildDeptTree(depts));
      this.contractTypeOptions.set(types);
    } catch {
      // Danh mục lỗi không chặn việc tra cứu chính.
    }
    // JSP cũ tải danh sách ngay khi mở màn hình.
    await this.search();
  }

  async search(): Promise<void> {
    this.loading.set(true);
    try {
      const list = await this.service.getRenewList({
        keyword: this.keyword().trim() || undefined,
        deptNos: this.selectedDeptCodes().join(',') || undefined,
        endDateFrom: formatDmy(this.endDateFrom()) || undefined,
        endDateTo: formatDmy(this.endDateTo()) || undefined,
        contractTypeCode: this.contractType() || undefined,
      });
      this.rows.set(list.map((row, idx) => toEditRow(row.personId || String(idx), row)));
    } catch {
      this.rows.set([]);
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.checkedKeys.set(new Set());
      this.loading.set(false);
    }
  }

  clearSearch(): void {
    this.keyword.set('');
    this.selectedDeptCodes.set([]);
    this.endDateFrom.set(null);
    this.endDateTo.set(null);
    this.contractType.set(null);
    this.search();
  }

  // ── Chọn dòng ────────────────────────────────────────────────────────
  isChecked(r: ContractEditRow): boolean {
    return this.checkedKeys().has(r.key);
  }

  setChecked(key: string, checked: boolean): void {
    const set = new Set(this.checkedKeys());
    if (checked) set.add(key);
    else set.delete(key);
    this.checkedKeys.set(set);
  }

  onAllChecked(checked: boolean): void {
    const set = new Set(this.checkedKeys());
    this.filteredRows().forEach((r) => (checked ? set.add(r.key) : set.delete(r.key)));
    this.checkedKeys.set(set);
  }

  // ── Sửa trên lưới ────────────────────────────────────────────────────
  onCellChange<K extends keyof ContractEditRow>(r: ContractEditRow, field: K, value: ContractEditRow[K]): void {
    r[field] = value;
    if (field === 'contractTypeCode') {
      const end = autoEndDate(r.contractTypeCode, r.startDate, false, RENEW_AUTO_END_TYPES);
      if (end !== undefined) r.endDate = end;
    }
    this.rows.update((list) => [...list]);
    // Giống bản cũ: sửa ô nào thì tự tick dòng đó.
    this.setChecked(r.key, true);
  }

  lengthOf(r: ContractEditRow): string {
    return contractLength(r.startDate, r.endDate, this.i18n.t('hrm.empinfo.YEAR', 'Năm'), this.i18n.t('hrm.empinfo.MONTH', 'Tháng'));
  }

  seniority(r: ContractEditRow): string {
    const y = r.row.seniorityYears;
    const m = r.row.seniorityMonths;
    if (y == null && m == null) return '';
    return `${y ?? 0} ${this.i18n.t('hrm.empinfo.YEAR', 'Năm')} ${m ?? 0} ${this.i18n.t('hrm.empinfo.MONTH', 'Tháng')}`;
  }

  // ── Ký kết (gia hạn) ─────────────────────────────────────────────────
  /** Port từ validateCallbackUpdateRenewContractByInsert() JSP cũ. */
  sign(): void {
    const selected = this.rows().filter((r) => this.checkedKeys().has(r.key));
    if (!selected.length) {
      this.message.error(this.i18n.t('hr.alert.message.viewPersonalInfo.checkBoxForChecked.xudqian', 'Xin chọn thông tin trước khi gia hạn'));
      return;
    }
    for (const r of selected) {
      if (!r.contractTypeCode) {
        this.message.error(this.i18n.t('hrm.alert.empinfo.contract_type_notnull', 'Loại hợp đồng không được trống!'));
        return;
      }
      if (!r.startDate) {
        this.message.error(this.i18n.t('hrm.alert.empinfo.contract_starttime_notnull', 'Ngày bắt đầu không được trống!'));
        return;
      }
      if (FIXED_TERM_CONTRACT_TYPES.has(r.contractTypeCode) && !r.endDate) {
        this.message.error(this.i18n.t('hrm.alert.empinfo.contract_endtime_notnull', 'Ngày kết thúc không được trống!'));
        return;
      }
      if (!isValidSalary(r.salary)) {
        this.message.error(this.i18n.t('cti.msg.salaryInvalid', 'Lương phải là số!'));
        return;
      }
    }
    const items: ContractSignItem[] = selected.map((r) => ({
      personId: r.row.personId,
      totalPeriod: r.row.totalPeriod,
      contractTypeCode: r.contractTypeCode ?? undefined,
      startContractDate: formatDmy(r.startDate),
      endContractDate: formatDmy(r.endDate),
      contractId: r.contractId.trim(),
      signDate: formatDmy(r.signDate),
      salary: r.salary.replace(/,/g, '').trim(),
      remark: r.remark.trim(),
    }));
    this.modal.confirm({
      nzTitle: this.i18n.t('hrm.alert.empinfo.Sure.renew', 'Đồng ý gia hạn không?'),
      nzOnOk: async () => {
        this.saving.set(true);
        try {
          const res = await this.service.renew(items);
          if (res.success) {
            this.message.success(this.i18n.t(res.messageKey ?? 'alert.message.add_success', 'Thêm thành công!'));
            await this.search();
          } else {
            this.message.error(this.i18n.t(res.messageKey ?? 'alert.message.add_fail', 'Lưu thất bại!'));
          }
        } catch {
          this.message.error(this.i18n.t('alert.message.add_fail', 'Lưu thất bại!'));
        } finally {
          this.saving.set(false);
        }
      },
    });
  }

  typeName(code: string | null): string {
    if (!code) return '';
    const opt = this.contractTypeOptions().find((o) => o.codeNo === code);
    return opt?.codeName || opt?.nameVi || code;
  }

  // ── Xuất Excel ───────────────────────────────────────────────────────
  exportExcel(): void {
    const rows = this.filteredRows();
    if (!rows.length) {
      this.message.warning(this.i18n.t('vapl.msg.noDataExport', 'Không có dữ liệu để xuất.'));
      return;
    }
    const header = [
      this.i18n.t('hr.viewPersonalInfo.title.TOTAL_PERIOD', 'Số lần'),
      this.i18n.t('display.emp.ben.serviceno', 'Mã nhân viên'),
      this.i18n.t('inct.salesman.Name', 'Họ tên'),
      this.i18n.t('public.title.deptName', 'Phòng ban'),
      this.i18n.t('hrm.contract.Rank', 'Chức vụ'),
      this.i18n.t('hr.viewPersonalInfo.title.DUTY_NAME', 'Chức danh'),
      this.i18n.t('hr.viewPersonalInfo.title.DOB', 'Ngày sinh'),
      this.i18n.t('hrm.empinfo.DATE_STARTED', 'Ngày vào làm'),
      this.i18n.t('hrm.empinfo.CONTRACTUAL_PERIOD', 'Thời hạn hợp đồng'),
      this.i18n.t('cti.title.currentContract', 'Hợp đồng hiện tại'),
      this.i18n.t('hrm.contract.number_of_years', 'Số năm'),
      this.i18n.t('hr.viewPersonalInfo.title.CONTRACT_TYPE', 'Loại hợp đồng'),
      this.i18n.t('hr.contract.title.xuqian.kaishiriqi', 'Ngày bắt đầu'),
      this.i18n.t('hr.contract.title.xuqian.jiehsuriqi', 'Ngày kết thúc'),
      this.i18n.t('ess.empInfo.age', 'Thời hạn'),
      this.i18n.t('hrm.contractInfo.CONTRACT_ID', 'Mã hợp đồng'),
      this.i18n.t('edu.trainAgreement.XIEYIQIANDINGRIQI.a', 'Ngày ký'),
      this.i18n.t('sys.mainHub.GONGZI.b', 'Lương'),
      this.i18n.t('hrm.empinfo.REMARK', 'Ghi chú'),
    ];
    const data: string[][] = [header];
    rows.forEach((r) =>
      data.push([
        r.row.totalPeriod ?? '',
        r.row.empId ?? '',
        r.row.localName ?? '',
        r.row.deptName ?? '',
        r.row.postGrade ?? '',
        r.row.rank ?? '',
        r.row.dob ?? '',
        r.row.dateStarted ?? '',
        r.row.contractPeriod ?? '',
        r.row.currentContactName ?? '',
        this.seniority(r),
        this.typeName(r.contractTypeCode),
        formatDmy(r.startDate),
        formatDmy(r.endDate),
        this.lengthOf(r),
        r.contractId,
        formatDmy(r.signDate),
        r.salary,
        r.remark,
      ]),
    );
    const sheet = XLSX.utils.aoa_to_sheet(data);
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, sheet, 'EXPIRED_CONTRACT');
    XLSX.writeFile(book, 'expired_contract.xlsx');
  }
}
