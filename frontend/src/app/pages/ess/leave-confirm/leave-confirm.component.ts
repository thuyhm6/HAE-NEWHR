import { CommonModule, formatDate } from '@angular/common';
import { Component, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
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

import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../../core/config/table-pagination.config';
import { I18nService } from '../../../i18n/i18n.service';
import { ApplyDetailModalComponent } from '../../../shared/apply-detail-modal/apply-detail-modal.component';
import { buildDeptTree } from '../../hrm/contract/contract-info.util';
import { ArPersonalListService, SyCodeOption } from '../ar-personal-list/ar-personal-list.service';
import {
  EMP_TYPE_PARENT_CODE,
  LEAVE_TYPE_MINUTES,
  LEAVE_TYPE_PARENT_CODE,
  LeaveConfirmFilter,
  LeaveConfirmRow,
  LeaveConfirmService,
} from './leave-confirm.service';
import { EmpSearchInputComponent } from '../../../shared/emp-search-input/emp-search-input.component';
import { DeptTreeSelectComponent } from '../../../shared/dept-tree-select/dept-tree-select.component';
import { QuickFilterComponent } from '../../../shared/quick-filter/quick-filter.component';
import { quickFilterRows } from '../../../shared/ess-list-utils';

interface EditableRow extends LeaveConfirmRow {
  checked: boolean;
  editHrComment: string;
}

/**
 * Xác nhận nghỉ phép (nhân sự duyệt/từ chối) - port từ JSP
 * WEB-INF/view/ess/arConfirm/viewLeaveConfirmList.jsp (ArConfirmCtroller#viewLeaveConfirmList) dự án cũ.
 * Giữ bộ lọc (Phòng ban / Mã NV-Họ tên / Thời gian / Loại NV / Loại nghỉ phép / Trạng thái),
 * thanh công cụ (Tra cứu / Duyệt hàng loạt / Từ chối hàng loạt) và các cột của JSP.
 * Cột "Ý kiến nhân sự" giữ lại vì procedure PR_LEAVE_CONFIRM hiện tại có tham số HR_COMMENT (không bắt buộc).
 */
@Component({
  selector: 'app-leave-confirm',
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
    ApplyDetailModalComponent,
  ],
  templateUrl: './leave-confirm.component.html',
  styleUrl: './leave-confirm.component.scss',
})
export class LeaveConfirmComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;

  @ViewChild('lcDetailModal') private detailModal?: ApplyDetailModalComponent;

  private readonly service = inject(LeaveConfirmService);
  private readonly commonService = inject(ArPersonalListService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  protected readonly i18n = inject(I18nService);

  // Bộ lọc - giống form viewLeaveConfirmListForm của JSP
  protected readonly deptNo = signal<string | null>(null);
  protected readonly keyword = signal('');
  protected readonly fromDate = signal<Date | null>(null);
  protected readonly toDate = signal<Date | null>(null);
  protected readonly empTypeCode = signal<string | null>(null);
  protected readonly leaveTypeCode = signal<string | null>(null);
  protected readonly confirmFlag = signal<string>('');

  protected readonly deptTreeNodes = signal<NzTreeNodeOptions[]>([]);
  protected readonly empTypeOptions = signal<SyCodeOption[]>([]);
  protected readonly leaveTypeOptions = signal<SyCodeOption[]>([]);

  protected readonly loading = signal(false);
  protected readonly rows = signal<EditableRow[]>([]);

  /** Lọc nhanh trên dữ liệu đã tải. */
  protected readonly quickFilter = signal('');
  protected readonly filteredRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));
  protected readonly pageIndex = signal(1);
  protected readonly pageSize = signal(TABLE_DEFAULT_PAGE_SIZE);
  protected readonly total = signal(0);

  /** Chỉ các dòng chưa xác nhận mới có checkbox (JSP: CONFIRM_FLAG = 0 hoặc null). */
  protected readonly selectableRows = computed(() => this.filteredRows().filter((r) => this.isPending(r)));
  protected readonly checkAll = signal(false);

  private drawCounter = 0;

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    const [depts, empTypes, leaveTypes] = await Promise.all([
      this.commonService.getAuthorizedDepartments().catch(() => []),
      this.commonService.getCodeList(EMP_TYPE_PARENT_CODE).catch(() => []),
      this.commonService.getCodeList(LEAVE_TYPE_PARENT_CODE).catch(() => []),
    ]);
    this.deptTreeNodes.set(buildDeptTree(depts));
    this.empTypeOptions.set(empTypes);
    this.leaveTypeOptions.set(leaveTypes);
    // JSP cũ tra cứu ngay khi mở màn hình.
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

  private buildFilter(): LeaveConfirmFilter {
    return {
      deptNo: this.deptNo() ?? undefined,
      searchEmpId: this.keyword().trim() || undefined,
      fromDate: toApiDate(this.fromDate()),
      toDate: toApiDate(this.toDate()),
      empTypeCode: this.empTypeCode() ?? undefined,
      searchLeaveTypeCode: this.leaveTypeCode() ?? undefined,
      confirmFlag: this.confirmFlag() || undefined,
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
      this.rows.set((res.data ?? []).map((row) => ({ ...row, checked: false, editHrComment: row.hrComment ?? '' })));
      this.total.set(res.recordsTotal ?? 0);
      this.checkAll.set(false);
    } catch {
      this.message.error(this.i18n.t('common.loadFail', 'Tải dữ liệu thất bại!'));
    } finally {
      this.loading.set(false);
    }
  }

  isPending(row: LeaveConfirmRow): boolean {
    return !row.confirmFlag || row.confirmFlag === '0';
  }

  toggleCheckAll(checked: boolean): void {
    this.checkAll.set(checked);
    this.selectableRows().forEach((row) => ((row as EditableRow).checked = checked));
  }

  onRowCheck(): void {
    const list = this.selectableRows() as EditableRow[];
    this.checkAll.set(list.length > 0 && list.every((r) => r.checked));
  }

  /** Thời lượng nghỉ - giống initEditFun_ar0903() của JSP (loại 141474 tính theo phút). */
  formatDuration(row: LeaveConfirmRow): string {
    const len = Number(row.applyLength ?? 0) || 0;
    const dayLabel = this.i18n.t('ar.viewsummaryparameteritem.title.day', 'Ngày');
    const hourLabel = this.i18n.t('ar.viewsummaryparameteritem.title.hour', 'Tiếng');
    if (row.leaveTypeCode === LEAVE_TYPE_MINUTES) {
      return len > 0 ? `${len} ${this.i18n.t('ar.viewitemparameter.title.fenzhong', 'Phút')}` : `0 ${hourLabel}`;
    }
    const dh = Number(row.dayHours ?? 0) || 0;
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

  /** Người đại diện: chỉ hiện khi người tạo đơn khác người nghỉ (JSP: PERSON_ID ne CREATED_BY). */
  proxyName(row: LeaveConfirmRow): string {
    return row.createdBy && row.personId !== row.createdBy ? (row.createdName ?? '') : '';
  }

  openDetail(row: LeaveConfirmRow): void {
    this.detailModal?.open(row.applyNo, row.leaveTypeCode, null);
  }

  /** Duyệt/Từ chối 1 dòng (leaveConfirmSingle của JSP). */
  confirmLine(row: EditableRow, flag: '1' | '2'): void {
    if (!row.applyNo) return;
    this.modal.confirm({
      nzTitle: this.i18n.t('hrm.alert.empinfo.Perform_operation', 'Đồng ý thực hiện không?'),
      nzOnOk: () => this.send([row.applyNo!], flag, row.editHrComment ?? '', false),
    });
  }

  /** Duyệt/Từ chối hàng loạt (leaveConfirmBatch của JSP). */
  batchAction(flag: '1' | '2'): void {
    const selected = this.rows().filter((r) => this.isPending(r) && r.checked && r.applyNo);
    if (!selected.length) {
      this.message.info(this.i18n.t('ar.viewPOtApplyInfoConfirmList.QINGXIANGOUXUANCAOZUOSHUJU.b', 'Xin chọn dữ liệu thực hiện'));
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('hrm.alert.empinfo.Perform_operation', 'Đồng ý thực hiện không?'),
      nzOnOk: () => this.send(selected.map((r) => r.applyNo!), flag, '', true),
    });
  }

  private async send(applyNos: string[], flag: '1' | '2', hrComment: string, batch: boolean): Promise<void> {
    try {
      const res = batch
        ? await this.service.confirmBatch(applyNos, flag, hrComment)
        : await this.service.confirmLine(applyNos[0], flag, hrComment);
      if (res.success) {
        this.message.success(this.i18n.t('pa.salary.canShu.caozuo_success', 'Thực hiện thành công!'));
      } else {
        this.message.error(res.error || this.i18n.t('pa.salary.canShu.caozuo_fail', 'Thực hiện thất bại!'));
      }
    } catch {
      this.message.error(this.i18n.t('pa.salary.canShu.caozuo_fail', 'Thực hiện thất bại!'));
    } finally {
      await this.loadPage();
    }
  }
}

function toApiDate(value: Date | null): string | undefined {
  return value ? formatDate(value, 'yyyy-MM-dd', 'en-US') : undefined;
}
