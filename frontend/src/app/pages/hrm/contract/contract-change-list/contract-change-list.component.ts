import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import * as XLSX from 'xlsx';

import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../../../core/config/table-pagination.config';
import { I18nService } from '../../../../i18n/i18n.service';
import { AttendanceExForBatchService, SyCodeOption } from '../../../ess/attendance-ex-for-batch/attendance-ex-for-batch.service';
import { CONTRACT_TYPE_PARENT_CODE, ContractInfoService, ContractSignItem } from '../contract-info.service';
import {
  ContractEditRow,
  FIXED_TERM_CONTRACT_TYPES,
  autoEndDate,
  contractLength,
  formatDmy,
  quickFilterMatch,
  toEditRow,
} from '../contract-info.util';
import { EmpSearchInputComponent } from '../../../../shared/emp-search-input/emp-search-input.component';

/**
 * Thay đổi hợp đồng (/hrm/contractInfo/viewContractChangeList) - port lại từ
 * hrm/contractInfo/viewContractChangeList.jsp (dự án Hanwha_HAE cũ).
 * - Tra cứu (theo mã/tên NV) các hợp đồng đang hiệu lực; JSP cũ chỉ tải dữ liệu sau khi bấm "Tra cứu".
 * - Sửa trực tiếp trên lưới: loại HĐ, ngày bắt đầu/kết thúc, mã HĐ, ngày ký, ghi chú (tự tick dòng).
 *   Đổi loại HĐ 1/2/3 năm tự tính ngày kết thúc = ADD_MONTHS(bắt đầu, n); HĐ không thời hạn xoá ngày kết thúc.
 * - "Ký kết": vô hiệu hợp đồng cũ (ACTIVITY = 0) và tạo bản ghi mới với dữ liệu đã sửa; "Xuất Excel" (.xlsx).
 */
@Component({
  selector: 'app-contract-change-list',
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
  ],
  templateUrl: './contract-change-list.component.html',
  styleUrl: './contract-change-list.component.scss',
})
export class ContractChangeListComponent implements OnInit {
  /** Danh sách số dòng/trang dùng chung - core/config/table-pagination.config.ts */
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;

  private readonly service = inject(ContractInfoService);
  private readonly codeService = inject(AttendanceExForBatchService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  protected readonly i18n = inject(I18nService);

  protected readonly keyword = signal('');
  protected readonly contractTypeOptions = signal<SyCodeOption[]>([]);

  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly rows = signal<ContractEditRow[]>([]);
  protected readonly checkedKeys = signal<Set<string>>(new Set());
  protected readonly quickFilter = signal('');

  protected readonly filteredRows = computed(() => {
    const text = this.quickFilter();
    return this.rows().filter((r) =>
      quickFilterMatch(
        [r.row.totalPeriod, r.row.localName, r.row.empId, r.row.deptName, r.row.postGrade, r.row.dateStarted, r.contractId, r.remark],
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
      this.contractTypeOptions.set(await this.codeService.getCodeList(CONTRACT_TYPE_PARENT_CODE));
    } catch {
      // Danh mục lỗi không chặn việc tra cứu chính.
    }
  }

  async search(): Promise<void> {
    this.loading.set(true);
    try {
      const list = await this.service.getChangeList({ keyword: this.keyword().trim() || undefined });
      this.rows.set(list.map((row, idx) => toEditRow(row.contractNo || String(idx), row)));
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
    this.rows.set([]);
    this.checkedKeys.set(new Set());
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
      const end = autoEndDate(r.contractTypeCode, r.startDate, false);
      if (end !== undefined) r.endDate = end;
    }
    this.rows.update((list) => [...list]);
    // Giống bản cũ: sửa ô nào thì tự tick dòng đó.
    this.setChecked(r.key, true);
  }

  lengthOf(r: ContractEditRow): string {
    return contractLength(r.startDate, r.endDate, this.i18n.t('hrm.empinfo.YEAR', 'Năm'), this.i18n.t('hrm.empinfo.MONTH', 'Tháng'));
  }

  // ── Ký kết (thay đổi) ────────────────────────────────────────────────
  /** Port từ validateCallbackChangeContract() JSP cũ. */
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
    }
    const items: ContractSignItem[] = selected.map((r) => ({
      contractNo: r.row.contractNo,
      totalPeriod: r.row.totalPeriod,
      contractTypeCode: r.contractTypeCode ?? undefined,
      startContractDate: formatDmy(r.startDate),
      endContractDate: formatDmy(r.endDate),
      contractId: r.contractId.trim(),
      signDate: formatDmy(r.signDate),
      remark: r.remark.trim(),
    }));
    this.modal.confirm({
      nzTitle: this.i18n.t('hrm.alert.empinfo.Sure.Sign', 'Đồng ý ký không?'),
      nzOnOk: async () => {
        this.saving.set(true);
        try {
          const res = await this.service.change(items);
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
      this.i18n.t('inct.salesman.Name', 'Họ tên'),
      this.i18n.t('display.emp.ben.serviceno', 'Mã nhân viên'),
      this.i18n.t('public.title.deptName', 'Phòng ban'),
      this.i18n.t('hrm.contract.Rank', 'Chức vụ'),
      this.i18n.t('hrm.empinfo.DATE_STARTED', 'Ngày vào làm'),
      this.i18n.t('hrm.contract.CONTRACT_TYPE', 'Loại hợp đồng'),
      this.i18n.t('zxc.hr.contract.CONTRACT_START_DATE', 'Ngày bắt đầu'),
      this.i18n.t('zxc.hr.contract.CONTRACT_END_DATE', 'Ngày kết thúc'),
      this.i18n.t('ess.empInfo.age', 'Thời hạn'),
      this.i18n.t('hrm.contractInfo.CONTRACT_ID', 'Mã hợp đồng'),
      this.i18n.t('edu.trainAgreement.XIEYIQIANDINGRIQI.a', 'Ngày ký'),
      this.i18n.t('hrm.empinfo.REMARK', 'Ghi chú'),
    ];
    const data: string[][] = [header];
    rows.forEach((r) =>
      data.push([
        r.row.totalPeriod ?? '',
        r.row.localName ?? '',
        r.row.empId ?? '',
        r.row.deptName ?? '',
        r.row.postGrade ?? '',
        r.row.dateStarted ?? '',
        this.typeName(r.contractTypeCode),
        formatDmy(r.startDate),
        formatDmy(r.endDate),
        this.lengthOf(r),
        r.contractId,
        formatDmy(r.signDate),
        r.remark,
      ]),
    );
    const sheet = XLSX.utils.aoa_to_sheet(data);
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, sheet, 'CONTRACT_CHANGE');
    XLSX.writeFile(book, 'contract_change_list.xlsx');
  }
}
