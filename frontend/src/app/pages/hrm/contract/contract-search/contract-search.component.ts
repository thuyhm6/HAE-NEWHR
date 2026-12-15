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
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTreeSelectModule } from 'ng-zorro-antd/tree-select';
import * as XLSX from 'xlsx';

import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../../../core/config/table-pagination.config';
import { I18nService } from '../../../../i18n/i18n.service';
import { ArPersonalListService } from '../../../ess/ar-personal-list/ar-personal-list.service';
import { AttendanceExForBatchService, SyCodeOption } from '../../../ess/attendance-ex-for-batch/attendance-ex-for-batch.service';
import { CONTRACT_TYPE_PARENT_CODE, ContractInfoRow, ContractInfoService, EMP_OFFICE_PARENT_CODE } from '../contract-info.service';
import { buildDeptTree, contractLength, formatDmy, parseDmy, quickFilterMatch } from '../contract-info.util';
import { EmpSearchInputComponent } from '../../../../shared/emp-search-input/emp-search-input.component';

interface SearchRow extends ContractInfoRow {
  contractLen: string;
}

/**
 * Tra cứu hợp đồng (/hrm/contractInfo/viewContractInfoForSearch) - port lại từ
 * hrm/contractInfo/viewContractInfoForSearch.jsp (dự án Hanwha_HAE cũ). Chỉ xem, không sửa.
 * - Lọc: mã/tên NV, ngày kết thúc từ/đến, ngày bắt đầu từ/đến, phòng ban, số lần ký (>= / =, 0-7),
 *   loại hợp đồng, trạng thái làm việc, chỉ hợp đồng hiện tại (Y/N).
 * - JSP cũ chỉ tải dữ liệu sau khi bấm "Tra cứu". Xuất Excel (.xlsx) phía client.
 */
@Component({
  selector: 'app-contract-search',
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
    NzSelectModule,
    NzTableModule,
    NzTreeSelectModule,
  ],
  templateUrl: './contract-search.component.html',
  styleUrl: './contract-search.component.scss',
})
export class ContractSearchComponent implements OnInit {
  /** Danh sách số dòng/trang dùng chung - core/config/table-pagination.config.ts */
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;
  /** Số lần ký 0-7 (select seach_CONCOUNT JSP cũ). */
  protected readonly countOptions = ['0', '1', '2', '3', '4', '5', '6', '7'];

  private readonly service = inject(ContractInfoService);
  private readonly deptService = inject(ArPersonalListService);
  private readonly codeService = inject(AttendanceExForBatchService);
  private readonly message = inject(NzMessageService);
  protected readonly i18n = inject(I18nService);

  // ── Bộ lọc ───────────────────────────────────────────────────────────
  protected readonly keyword = signal('');
  protected readonly endDateFrom = signal<Date | null>(null);
  protected readonly endDateTo = signal<Date | null>(null);
  protected readonly startDateFrom = signal<Date | null>(null);
  protected readonly startDateTo = signal<Date | null>(null);
  protected readonly selectedDeptCodes = signal<string[]>([]);
  protected readonly eqOrMore = signal('0');
  protected readonly conCount = signal('0');
  protected readonly contractType = signal<string | null>(null);
  protected readonly statusCode = signal<string | null>(null);
  protected readonly showAllFlag = signal('N');

  protected readonly deptTreeNodes = signal<NzTreeNodeOptions[]>([]);
  protected readonly contractTypeOptions = signal<SyCodeOption[]>([]);
  protected readonly statusOptions = signal<SyCodeOption[]>([]);

  // ── Lưới ─────────────────────────────────────────────────────────────
  protected readonly loading = signal(false);
  protected readonly rows = signal<SearchRow[]>([]);
  protected readonly quickFilter = signal('');
  protected readonly filteredRows = computed(() => {
    const text = this.quickFilter();
    return this.rows().filter((r) =>
      quickFilterMatch(
        [r.totalPeriod, r.empId, r.localName, r.deptName, r.postGrade, r.positionNoName, r.dateStarted, r.contractTypeCodeName, r.startContractDate, r.endContractDate, r.contractLen, r.workContent, r.contractId, r.signDate, r.salary, r.remark, r.signerName, r.signedDate],
        text,
      ),
    );
  });

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    try {
      const [depts, types, statuses] = await Promise.all([
        this.deptService.getAuthorizedDepartments(),
        this.codeService.getCodeList(CONTRACT_TYPE_PARENT_CODE),
        this.codeService.getCodeList(EMP_OFFICE_PARENT_CODE),
      ]);
      this.deptTreeNodes.set(buildDeptTree(depts));
      this.contractTypeOptions.set(types);
      this.statusOptions.set(statuses);
    } catch {
      // Danh mục lỗi không chặn việc tra cứu chính.
    }
  }

  async search(): Promise<void> {
    this.loading.set(true);
    try {
      const list = await this.service.getSearchList({
        keyword: this.keyword().trim() || undefined,
        deptNos: this.selectedDeptCodes().join(',') || undefined,
        endDateFrom: formatDmy(this.endDateFrom()) || undefined,
        endDateTo: formatDmy(this.endDateTo()) || undefined,
        startDateFrom: formatDmy(this.startDateFrom()) || undefined,
        startDateTo: formatDmy(this.startDateTo()) || undefined,
        eqOrMore: this.eqOrMore(),
        conCount: this.conCount(),
        contractTypeCode: this.contractType() || undefined,
        statusCode: this.statusCode() || undefined,
        showAllFlag: this.showAllFlag(),
      });
      const yearLabel = this.i18n.t('hrm.empinfo.YEAR', 'Năm');
      const monthLabel = this.i18n.t('hrm.empinfo.MONTH', 'Tháng');
      this.rows.set(
        list.map((r) => ({
          ...r,
          contractLen: contractLength(parseDmy(r.startContractDate), parseDmy(r.endContractDate), yearLabel, monthLabel),
        })),
      );
    } catch {
      this.rows.set([]);
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.loading.set(false);
    }
  }

  clearSearch(): void {
    this.keyword.set('');
    this.endDateFrom.set(null);
    this.endDateTo.set(null);
    this.startDateFrom.set(null);
    this.startDateTo.set(null);
    this.selectedDeptCodes.set([]);
    this.eqOrMore.set('0');
    this.conCount.set('0');
    this.contractType.set(null);
    this.statusCode.set(null);
    this.showAllFlag.set('N');
  }

  /** JSP cũ chỉ hiển thị 10 ký tự đầu của ghi chú (đầy đủ ở tooltip). */
  shortRemark(value?: string): string {
    if (!value) return '';
    return value.length > 10 ? value.substring(0, 10) : value;
  }

  exportExcel(): void {
    const rows = this.filteredRows();
    if (!rows.length) {
      this.message.warning(this.i18n.t('vapl.msg.noDataExport', 'Không có dữ liệu để xuất.'));
      return;
    }
    const header = [
      this.i18n.t('hrm.contract.NO', 'STT'),
      this.i18n.t('hr.viewPersonalInfo.title.TOTAL_PERIOD', 'Số lần'),
      this.i18n.t('display.emp.ben.serviceno', 'Mã nhân viên'),
      this.i18n.t('inct.salesman.Name', 'Họ tên'),
      this.i18n.t('public.title.deptName', 'Phòng ban'),
      this.i18n.t('hrm.contract.Rank', 'Chức vụ'),
      this.i18n.t('ess.infoApply.title.dutyName', 'Chức danh'),
      this.i18n.t('hrm.empinfo.DATE_STARTED', 'Ngày vào làm'),
      this.i18n.t('hrm.contract.CONTRACT_TYPE', 'Loại hợp đồng'),
      this.i18n.t('hrm.empinfo.Contract_start_date', 'Ngày bắt đầu'),
      this.i18n.t('hrm.empinfo.Contract_end_date', 'Ngày kết thúc'),
      this.i18n.t('ess.empInfo.age', 'Thời hạn'),
      this.i18n.t('ess.infoApply.title.workContent', 'Nội dung công việc'),
      this.i18n.t('hrm.contractInfo.CONTRACT_ID', 'Mã hợp đồng'),
      this.i18n.t('edu.trainAgreement.XIEYIQIANDINGRIQI.a', 'Ngày ký'),
      this.i18n.t('sys.mainHub.GONGZI.b', 'Lương'),
      this.i18n.t('hrm.empinfo.REMARK', 'Ghi chú'),
      this.i18n.t('hrm.contractInfo.QIANDING_REN.Z', 'Người ký'),
      this.i18n.t('hrm.contractInfo.QIANDING_DATE.Z', 'Thời gian'),
    ];
    const data: (string | number)[][] = [header];
    rows.forEach((r, idx) =>
      data.push([
        idx + 1,
        r.totalPeriod ?? '',
        r.empId ?? '',
        r.localName ?? '',
        r.deptName ?? '',
        r.postGrade ?? '',
        r.positionNoName ?? '',
        r.dateStarted ?? '',
        r.contractTypeCodeName ?? '',
        r.startContractDate ?? '',
        r.endContractDate ?? '',
        r.contractLen,
        r.workContent ?? '',
        r.contractId ?? '',
        r.signDate ?? '',
        r.salary ?? '',
        r.remark ?? '',
        r.signerName ?? '',
        r.signedDate ?? '',
      ]),
    );
    const sheet = XLSX.utils.aoa_to_sheet(data);
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, sheet, 'CONTRACT_SEARCH');
    XLSX.writeFile(book, 'contract_search.xlsx');
  }
}
