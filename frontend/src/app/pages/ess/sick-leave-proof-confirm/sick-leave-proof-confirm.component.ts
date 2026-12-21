import { CommonModule, formatDate } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzTreeNodeOptions } from 'ng-zorro-antd/core/tree';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule, NzTableQueryParams } from 'ng-zorro-antd/table';

import { TABLE_PAGE_SIZE_OPTIONS } from '../../../core/config/table-pagination.config';
import { I18nService } from '../../../i18n/i18n.service';
import { buildDeptTree } from '../../hrm/contract/contract-info.util';
import { ArPersonalListService, SyCodeOption } from '../ar-personal-list/ar-personal-list.service';
import { EMP_TYPE_PARENT_CODE } from '../leave-confirm/leave-confirm.service';
import { SickLeaveProofConfirmService, SickLeaveProofFilter, SickLeaveProofRow } from './sick-leave-proof-confirm.service';
import { EmpSearchInputComponent } from '../../../shared/emp-search-input/emp-search-input.component';
import { DeptTreeSelectComponent } from '../../../shared/dept-tree-select/dept-tree-select.component';
import { QuickFilterComponent } from '../../../shared/quick-filter/quick-filter.component';
import { quickFilterRows } from '../../../shared/ess-list-utils';

interface CheckableRow extends SickLeaveProofRow {
  checked: boolean;
}

/**
 * Xác nhận nộp giấy tờ nghỉ ốm (HR đánh dấu đơn nghỉ ốm/thai sản... đã nộp chứng từ) - port từ JSP
 * WEB-INF/view/ess/arConfirm/viewSickLeaveProofConfirmList.jsp (ArConfirmCtroller#viewSickLeaveProofConfirmList) dự án cũ.
 * Bộ lọc: Phòng ban / Mã NV-Họ tên / Thời gian / Loại nhân viên / Trạng thái nộp.
 * Thao tác: Tra cứu, "Xác nhận" (đánh dấu PROOF_YN = 1) cho các dòng chọn hoặc từng dòng.
 */
@Component({
  selector: 'app-sick-leave-proof-confirm',
  standalone: true,
  imports: [
    QuickFilterComponent,
    EmpSearchInputComponent,
    CommonModule,
    FormsModule,
    NzButtonModule,
    NzCardModule,
    NzCheckboxModule,
    NzDatePickerModule,
    NzFormModule,
    NzGridModule,
    NzIconModule,
    NzInputModule,
    NzModalModule,
    NzSelectModule,
    NzTableModule,
    DeptTreeSelectComponent,
  ],
  templateUrl: './sick-leave-proof-confirm.component.html',
  styleUrl: './sick-leave-proof-confirm.component.scss',
})
export class SickLeaveProofConfirmComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;

  private readonly service = inject(SickLeaveProofConfirmService);
  private readonly commonService = inject(ArPersonalListService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  protected readonly i18n = inject(I18nService);

  protected readonly deptNo = signal<string | null>(null);
  protected readonly keyword = signal('');
  protected readonly fromDate = signal<Date | null>(null);
  protected readonly toDate = signal<Date | null>(null);
  protected readonly empTypeCode = signal<string | null>(null);
  /** Mặc định "Chưa nộp" (0): vào màn hình là thấy ngay các đơn chưa nộp giấy khám bệnh. */
  protected readonly proofYn = signal<string>('0');

  protected readonly deptTreeNodes = signal<NzTreeNodeOptions[]>([]);
  protected readonly empTypeOptions = signal<SyCodeOption[]>([]);

  protected readonly loading = signal(false);
  protected readonly rows = signal<CheckableRow[]>([]);

  /** Lọc nhanh trên dữ liệu đã tải. */
  protected readonly quickFilter = signal('');
  protected readonly filteredRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));
  protected readonly pageIndex = signal(1);
  /** JSP cũ: mặc định 50 dòng/trang. */
  protected readonly pageSize = signal(50);
  protected readonly total = signal(0);

  protected readonly selectableRows = computed(() => this.filteredRows().filter((r) => !this.isSubmitted(r)));
  protected readonly checkAll = signal(false);

  private drawCounter = 0;

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    const [depts, empTypes] = await Promise.all([
      this.commonService.getAuthorizedDepartments().catch(() => []),
      this.commonService.getCodeList(EMP_TYPE_PARENT_CODE).catch(() => []),
    ]);
    this.deptTreeNodes.set(buildDeptTree(depts));
    this.empTypeOptions.set(empTypes);
    await this.loadPage();
  }

  codeLabel(opt: SyCodeOption): string {
    return opt.codeName || opt.nameVi || opt.codeNo;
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

  private buildFilter(): SickLeaveProofFilter {
    return {
      deptNo: this.deptNo() ?? undefined,
      searchEmpId: this.keyword().trim() || undefined,
      fromDate: toApiDate(this.fromDate()),
      toDate: toApiDate(this.toDate()),
      empTypeCode: this.empTypeCode() ?? undefined,
      proofYn: this.proofYn() || undefined,
    };
  }

  private async loadPage(): Promise<void> {
    this.loading.set(true);
    try {
      const start = (this.pageIndex() - 1) * this.pageSize();
      const res = await this.service.getPageList(this.buildFilter(), ++this.drawCounter, start, this.pageSize());
      if (res.error) {
        this.message.error(res.error);
      }
      this.rows.set((res.data ?? []).map((row) => ({ ...row, checked: false })));
      this.total.set(res.recordsTotal ?? 0);
      this.checkAll.set(false);
    } catch {
      this.message.error(this.i18n.t('common.loadFail', 'Tải dữ liệu thất bại!'));
    } finally {
      this.loading.set(false);
    }
  }

  isSubmitted(row: SickLeaveProofRow): boolean {
    return row.proofYn === '1';
  }

  toggleCheckAll(checked: boolean): void {
    this.checkAll.set(checked);
    this.selectableRows().forEach((row) => ((row as CheckableRow).checked = checked));
  }

  onRowCheck(): void {
    const list = this.selectableRows() as CheckableRow[];
    this.checkAll.set(list.length > 0 && list.every((r) => r.checked));
  }

  /** Cách kết thúc nghỉ phép: "x Ngày y Tiếng" hoặc "0 Ngày" khi đã kết thúc (JSP: OVER_DAY/OVER_HOUR). */
  formatOverTime(row: SickLeaveProofRow): string {
    const day = Number(row.overDay ?? 0) || 0;
    const hour = Number(row.overHour ?? 0) || 0;
    const dayLabel = this.i18n.t('ar.viewsummaryparameteritem.title.day', 'Ngày');
    if (day <= 0 && hour <= 0) {
      return `0 ${dayLabel}`;
    }
    return `${day} ${dayLabel} ${hour} ${this.i18n.t('ar.viewsummaryparameteritem.title.hour', 'Tiếng')}`;
  }

  /** Thời lượng nghỉ (ngày/giờ theo DAY_HOURS) - initEditFun_ar0903() của JSP. */
  formatDuration(row: SickLeaveProofRow): string {
    const len = Number(row.applyLength ?? 0) || 0;
    const dh = Number(row.dayHours ?? 0) || 0;
    const dayLabel = this.i18n.t('ar.viewsummaryparameteritem.title.day', 'Ngày');
    const hourLabel = this.i18n.t('ar.viewsummaryparameteritem.title.hour', 'Tiếng');
    if (!dh) {
      return `${len} ${hourLabel}`;
    }
    const days = Math.floor(len / dh);
    const hours = +(len % dh).toFixed(2);
    let text = '';
    if (days > 0) text += `${days} ${dayLabel}`;
    if (hours > 0) text += `${text ? ' ' : ''}${hours} ${hourLabel}`;
    return text || `0 ${hourLabel}`;
  }

  proxyName(row: SickLeaveProofRow): string {
    return row.createdBy && row.personId !== row.createdBy ? (row.createdName ?? '') : '';
  }

  /** "Xác nhận" 1 dòng (sickLeaveProofConfirmSingle của JSP). */
  confirmLine(row: SickLeaveProofRow): void {
    if (row.applyNo) {
      this.askAndSend([row.applyNo]);
    }
  }

  /** "Xác nhận" các dòng đã chọn (leaveConfirmBatch(1) của JSP). */
  confirmSelected(): void {
    const applyNos = this.rows().filter((r) => !this.isSubmitted(r) && r.checked && r.applyNo).map((r) => r.applyNo!);
    if (!applyNos.length) {
      this.message.info(this.i18n.t('ar.viewPOtApplyInfoConfirmList.QINGXIANGOUXUANCAOZUOSHUJU.b', 'Xin chọn dữ liệu thực hiện'));
      return;
    }
    this.askAndSend(applyNos);
  }

  private askAndSend(applyNos: string[]): void {
    this.modal.confirm({
      nzTitle: this.i18n.t('hrm.alert.empinfo.Perform_operation', 'Đồng ý thực hiện không?'),
      nzOnOk: async () => {
        try {
          const res = await this.service.confirm(applyNos, '1');
          const text = this.i18n.t(res.messageKey ?? '', res.message ?? '');
          if (res.success) {
            this.message.success(text || this.i18n.t('pa.salary.canShu.caozuo_success', 'Thực hiện thành công!'));
          } else {
            this.message.error(text || this.i18n.t('pa.salary.canShu.caozuo_fail', 'Thực hiện thất bại!'));
          }
        } catch {
          this.message.error(this.i18n.t('pa.salary.canShu.caozuo_fail', 'Thực hiện thất bại!'));
        } finally {
          await this.loadPage();
        }
      },
    });
  }
}

function toApiDate(value: Date | null): string | undefined {
  return value ? formatDate(value, 'yyyy-MM-dd', 'en-US') : undefined;
}
