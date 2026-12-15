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

/**
 * Ký kết hợp đồng (/hrm/contractInfo/viewNOContractInfo) - port lại từ
 * hrm/contractInfo/viewNOContractInfo.jsp (dự án Hanwha_HAE cũ).
 * - Danh sách nhân viên CHƯA có hợp đồng (lọc phòng ban, mã/tên NV).
 * - Sửa trực tiếp trên lưới: loại HĐ, ngày bắt đầu/kết thúc, mã HĐ, ngày ký, lương, ghi chú
 *   (sửa ô nào tự tick dòng đó). Đổi loại HĐ 1/2/3 năm tự tính ngày kết thúc = ADD_MONTHS(bắt đầu - 1, n),
 *   HĐ không xác định thời hạn thì xoá ngày kết thúc; thời hạn HĐ tự tính lại.
 * - "Thực hiện tất cả": gán loại HĐ / ngày bắt đầu / ngày kết thúc cho các dòng đã tick.
 * - "Ký kết": lưu các dòng đã tick (HR_CONTRACT, TOTAL_PERIOD = 1); "Xuất Excel" (.xlsx) phía client.
 */
@Component({
  selector: 'app-no-contract-info',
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
  templateUrl: './no-contract-info.component.html',
  styleUrl: './no-contract-info.component.scss',
})
export class NoContractInfoComponent implements OnInit {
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
  protected readonly deptTreeNodes = signal<NzTreeNodeOptions[]>([]);
  protected readonly contractTypeOptions = signal<SyCodeOption[]>([]);

  // ── Thực hiện tất cả ─────────────────────────────────────────────────
  protected readonly fillContractType = signal<string | null>(null);
  protected readonly fillStartDate = signal<Date | null>(null);
  protected readonly fillEndDate = signal<Date | null>(null);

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
        [r.row.empId, r.row.localName, r.row.deptName, r.row.postGrade, r.row.positionNoName, r.row.dateStarted, r.row.endProbationDate, r.contractId, r.salary, r.remark],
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
      const list = await this.service.getNoContractList({
        keyword: this.keyword().trim() || undefined,
        deptNos: this.selectedDeptCodes().join(',') || undefined,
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
      const end = autoEndDate(r.contractTypeCode, r.startDate, true);
      if (end !== undefined) r.endDate = end;
    }
    this.rows.update((list) => [...list]);
    // Giống bản cũ: sửa ô nào thì tự tick dòng đó.
    this.setChecked(r.key, true);
  }

  lengthOf(r: ContractEditRow): string {
    return contractLength(r.startDate, r.endDate, this.i18n.t('hrm.empinfo.YEAR', 'Năm'), this.i18n.t('hrm.empinfo.MONTH', 'Tháng'));
  }

  /** "Thực hiện tất cả" - port từ fillItem() JSP cũ (chỉ gán các ô đã nhập). */
  applyFill(): void {
    const keys = this.checkedKeys();
    if (!keys.size) {
      this.message.error(this.i18n.t('ar.viewApplyAttenanceManagentInfoList.QINGXUANZEXIUGAINEIRONG.b', 'Xin chọn nội dung sửa'));
      return;
    }
    const type = this.fillContractType();
    const start = this.fillStartDate();
    const end = this.fillEndDate();
    this.rows().forEach((r) => {
      if (!keys.has(r.key)) return;
      if (type) r.contractTypeCode = type;
      if (start) r.startDate = start;
      if (end) r.endDate = end;
    });
    this.rows.update((list) => [...list]);
  }

  // ── Ký kết ───────────────────────────────────────────────────────────
  /** Port từ validateCallbackInsertContract() JSP cũ. */
  sign(): void {
    const selected = this.rows().filter((r) => this.checkedKeys().has(r.key));
    if (!selected.length) {
      this.message.info(this.i18n.t('hr.alert.message.viewPersonalInfo.checkBoxForChecked.qianding', 'Xin chọn thông tin trước khi ký'));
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
      totalPeriod: '1',
      contractTypeCode: r.contractTypeCode ?? undefined,
      startContractDate: formatDmy(r.startDate),
      endContractDate: formatDmy(r.endDate),
      contractId: r.contractId.trim(),
      signDate: formatDmy(r.signDate),
      salary: r.salary.replace(/,/g, '').trim(),
      remark: r.remark.trim(),
    }));
    this.modal.confirm({
      nzTitle: this.i18n.t('hrm.alert.empinfo.Sure.Sign', 'Đồng ý ký không?'),
      nzOnOk: async () => {
        this.saving.set(true);
        try {
          const res = await this.service.signNew(items);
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
      this.i18n.t('display.emp.ben.serviceno', 'Mã nhân viên'),
      this.i18n.t('inct.salesman.Name', 'Họ tên'),
      this.i18n.t('public.title.deptName', 'Phòng ban'),
      this.i18n.t('hrm.contract.Rank', 'Chức vụ'),
      this.i18n.t('ess.infoApply.title.dutyName', 'Chức danh'),
      this.i18n.t('hrm.empinfo.DATE_STARTED', 'Ngày vào làm'),
      this.i18n.t('hrm.empinfo.END_PROBATION_DATE', 'Ngày kết thúc thử việc'),
      this.i18n.t('hr.viewPersonalInfo.title.CONTRACT_TYPE', 'Loại hợp đồng'),
      this.i18n.t('hr.viewPersonalInfo.title.TRADEUNION_ADDDATE', 'Ngày bắt đầu'),
      this.i18n.t('hr.viewPersonalInfo.title.TRADEUNION_QUITDATE', 'Ngày kết thúc'),
      this.i18n.t('ess.empInfo.age', 'Thời hạn'),
      this.i18n.t('hrm.contractInfo.CONTRACT_ID', 'Mã hợp đồng'),
      this.i18n.t('edu.trainAgreement.XIEYIQIANDINGRIQI.a', 'Ngày ký'),
      this.i18n.t('hrm.contract.GONGZI.Z', 'Lương'),
      this.i18n.t('hr.viewPersonalInfo.title.TRADEUNION_REMARK', 'Ghi chú'),
    ];
    const data: string[][] = [header];
    rows.forEach((r) =>
      data.push([
        r.row.empId ?? '',
        r.row.localName ?? '',
        r.row.deptName ?? '',
        r.row.postGrade ?? '',
        r.row.positionNoName ?? '',
        r.row.dateStarted ?? '',
        r.row.endProbationDate ?? '',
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
    XLSX.utils.book_append_sheet(book, sheet, 'NO_CONTRACT');
    XLSX.writeFile(book, 'no_contract_info.xlsx');
  }
}
