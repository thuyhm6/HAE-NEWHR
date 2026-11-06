import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzTreeNodeOptions } from 'ng-zorro-antd/core/tree';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTreeSelectModule } from 'ng-zorro-antd/tree-select';
import * as XLSX from 'xlsx';

import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../../core/config/table-pagination.config';
import { I18nService } from '../../../i18n/i18n.service';
import { TabService } from '../../../shell/tab.service';
import { EvsAffirmorSetupService } from '../../evs/evs-affirmor-setup/evs-affirmor-setup.service';
import { EmployeeSearchResult, EmpSearchService } from '../../hrm/empinfo/shared/emp-search.service';
import {
  ActionResponse,
  DistinctOption,
  DOWNLOAD_TEMPLATE_URL,
  PaInputItemDataEditRow,
  PaInputItemDataRow,
  PaInputItemDataService,
  PaParamItemOption,
  SyCodeOption,
} from './pa-input-item-data.service';

/** DISTINCT_FIELD của hạng mục nhập theo nhân viên (PA_PARAM_DATA). */
const DISTINCT_PERSON = 'PERSON_ID';
/** Mã cha SY_CODE của chức vụ - combinParentNo="14014036,14015815,14015814" ở JSP cũ. */
const POST_GRADE_PARENT_CODES = ['14014036', '14015815', '14015814'];
/** Mã cha SY_CODE của chức danh (POSITION_NO) - parentNo="13813" ở JSP cũ. */
const DUTY_PARENT_CODE = '13813';
/** Hạng mục bắt buộc nhập giá trị (PARAM_NO == 52 ở JSP cũ). */
const REQUIRED_VALUE_PARAM_NO = '52';

/** Tiêu đề nhóm hạng mục theo itemType - giống <c:choose> trong viewPaInputItemData.jsp. */
const ITEM_TYPE_TITLES: Record<string, [string, string]> = {
  '1': ['pa.viewSalaryCodeList.BIAOZHUNXIANGMU.b', 'Hạng mục tiêu chuẩn'],
  '2': ['pa.viewSalaryCodeList.ZHIFUTIAOZHENGXIANGMU.b', 'Điều chỉnh trả lương'],
  '3': ['pa.viewSalaryCodeList.ZHIFULIWAIXIANGMU.b', 'Trả lương ngoại lệ'],
  '4': ['pa.viewSalaryCodeList.KOUCHUTIAOZHENGXIANGMU.b', 'Điều chỉnh khoản trừ'],
  '5': ['pa.viewSalaryCodeList.KOUCHULIWAIXIANGMU.b', 'Khoản trừ ngoại lệ'],
  '6': ['pa.viewPaMain.BAOXIANBIAOZHUNXIANGMU.C', 'Tiêu chuẩn bảo hiểm'],
  '7': ['pa.viewPaMain.BAOXIANBUJIAOXIANGMU.C', 'Truy bù bảo hiểm'],
  '8': ['pa.viewPaMain.BAOXIANBUKOUXIANGMU.C', 'Truy thu bảo hiểm'],
  '9': ['pa.viewPaMain.BAOXIANLIWAIXIANGMU.C', 'Bảo hiểm ngoại lệ'],
  '10': ['pa.viewPaMain.SHOUGONGSHANGCHUANTONGJIXIANGMU.C', 'Hạng mục thống kê nhập tay'],
};

/** Cách gộp giá trị trong kỳ lương (PA_PARAM_ITEM_PARAM.CAL_MODE) - hiển thị trên thanh công cụ. */
const CAL_MODE_LABELS: Record<string, [string, string]> = {
  SUM: ['pa.calMode.SUM', 'Cộng dồn'],
  PRORATE: ['pa.calMode.PRORATE', 'Bình quân theo ngày'],
  LAST: ['pa.calMode.LAST', 'Giá trị mới nhất'],
};

/** dd/MM/yyyy -> Date (00:00 giờ địa phương); rỗng/sai định dạng -> null. */
function parseDmy(val?: string | null): Date | null {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec((val ?? '').trim());
  if (!m) return null;
  const d = new Date(+m[3], +m[2] - 1, +m[1]);
  return isNaN(d.getTime()) ? null : d;
}

/** Date -> dd/MM/yyyy (định dạng ngày gửi API START_DATE / END_DATE). */
function formatDmy(d: Date | null): string {
  if (!d) return '';
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
}

/** So sánh theo ngày (bỏ giờ phút). */
function dayValue(d: Date): number {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

function toYearMonth(d: Date | null): string {
  if (!d) return '';
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/**
 * Nhập dữ liệu hạng mục lương (viewPaInputItemData) - port từ viewPaInputItemData.jsp
 * (danh sách hạng mục bên trái) + viewPaInputItemDataList.jsp (bảng sửa inline bên phải)
 * + addPaInputItemDataView.jsp (popup thêm mới) của dự án cũ.
 *
 * - Hạng mục DISTINCT_FIELD = PERSON_ID: dữ liệu theo nhân viên (PA_PARAM_DATA).
 * - Hạng mục khác (chức vụ, chức danh, công ty...): dữ liệu PA_PARAM_DATA_OTHER, cột theo DISTINCT_FIELD_NAME.
 * - Sửa trực tiếp trên bảng: đổi giá trị sẽ tự tick dòng, bấm "Lưu" để lưu các dòng đã tick.
 * - Import Excel ghi vào bảng tạm rồi mở tab viewImportExcelTempPaParamList để duyệt trước khi lưu.
 */
@Component({
  selector: 'app-pa-input-item-data',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NzButtonModule,
    NzCheckboxModule,
    NzDatePickerModule,
    NzIconModule,
    NzInputModule,
    NzModalModule,
    NzSelectModule,
    NzTableModule,
    NzTreeSelectModule,
  ],
  templateUrl: './pa-input-item-data.component.html',
  styleUrl: './pa-input-item-data.component.scss',
})
export class PaInputItemDataComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;
  protected readonly downloadTemplateUrl = DOWNLOAD_TEMPLATE_URL;

  private readonly service = inject(PaInputItemDataService);
  private readonly deptService = inject(EvsAffirmorSetupService);
  private readonly empService = inject(EmpSearchService);
  private readonly route = inject(ActivatedRoute);
  private readonly tabs = inject(TabService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  protected readonly i18n = inject(I18nService);

  protected readonly itemType = signal('');
  protected readonly itemTypeTitle = computed(() => {
    const t = ITEM_TYPE_TITLES[this.itemType()];
    return t ? this.i18n.t(t[0], t[1]) : this.i18n.t('pa.inputItemData.itemList', 'Hạng mục tiêu chuẩn');
  });

  // ── Danh sách hạng mục (trái) ────────────────────────────────────────────
  protected readonly items = signal<PaParamItemOption[]>([]);
  protected readonly itemsLoading = signal(false);
  protected readonly selectedItem = signal<PaParamItemOption | null>(null);
  protected readonly distinctField = computed(() => this.selectedItem()?.distinctField ?? '');
  protected readonly isPerson = computed(() => this.distinctField() === DISTINCT_PERSON);
  protected readonly hasField2 = computed(() => !!this.selectedItem()?.distinctField2nd);
  protected readonly calModeLabel = computed(() => {
    const l = CAL_MODE_LABELS[this.selectedItem()?.calMode || 'SUM'] ?? CAL_MODE_LABELS['SUM'];
    return this.i18n.t(l[0], l[1]);
  });
  /** Excel xuất/nhập chỉ có với hạng mục theo nhân viên / chức vụ (giống JSP cũ). */
  protected readonly canExport = computed(() => this.isPerson() || this.distinctField() === 'POST_GRADE_NO');

  // ── Điều kiện tìm kiếm ───────────────────────────────────────────────────
  protected readonly searchEmp = signal('');
  protected readonly searchRemark = signal('');
  protected readonly searchDeptNo = signal<string | null>(null);
  protected readonly searchCodeNo = signal<string | null>(null);
  protected readonly searchMonth = signal<Date | null>(new Date());
  protected readonly deptTreeNodes = signal<NzTreeNodeOptions[]>([]);
  protected readonly postGradeOptions = signal<SyCodeOption[]>([]);
  protected readonly dutyOptions = signal<SyCodeOption[]>([]);
  /** Danh mục mã cho ô lọc "Chức vụ"/"Chức danh" theo DISTINCT_FIELD. */
  protected readonly codeOptions = computed(() =>
    this.distinctField() === 'POSITION_NO' ? this.dutyOptions() : this.postGradeOptions(),
  );
  protected readonly showCodeFilter = computed(() =>
    ['PERSON_ID', 'POSITION_NO', 'POST_GRADE_NO'].includes(this.distinctField()),
  );
  protected readonly codeFilterLabel = computed(() =>
    this.distinctField() === 'POSITION_NO'
      ? this.i18n.t('ess.infoApply.title.dutyName', 'Chức danh')
      : this.i18n.t('ess.trans.title.postGradeName', 'Chức vụ'),
  );

  // ── Bảng dữ liệu (phải) ──────────────────────────────────────────────────
  protected readonly rows = signal<PaInputItemDataEditRow[]>([]);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly total = signal(0);
  protected readonly pageIndex = signal(1);
  protected readonly pageSize = signal(TABLE_DEFAULT_PAGE_SIZE);
  protected readonly checkedIds = signal<Set<number>>(new Set());
  protected readonly allChecked = computed(() => this.rows().length > 0 && this.checkedIds().size === this.rows().length);
  protected readonly indeterminate = computed(() => this.checkedIds().size > 0 && !this.allChecked());

  // ── Popup thêm mới ───────────────────────────────────────────────────────
  protected readonly addVisible = signal(false);
  protected readonly addSaving = signal(false);
  protected readonly addEmpKeyword = signal('');
  protected readonly addPersonId = signal('');
  protected readonly addEmpInfo = signal('');
  protected readonly addEmpOptions = signal<EmployeeSearchResult[]>([]);
  protected readonly addEmpPickerVisible = signal(false);
  protected readonly addField1 = signal<string | null>(null);
  protected readonly addField2 = signal<string | null>(null);
  protected readonly field1Options = signal<DistinctOption[]>([]);
  protected readonly field2Options = signal<DistinctOption[]>([]);
  protected readonly addReturnValue = signal('');
  protected readonly addStartDate = signal<Date | null>(null);
  protected readonly addEndDate = signal<Date | null>(null);
  protected readonly addRemark = signal('');

  // ── Import Excel ─────────────────────────────────────────────────────────
  protected readonly importVisible = signal(false);
  protected readonly importFile = signal<File | null>(null);
  protected readonly importing = signal(false);

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    this.itemType.set(this.route.snapshot.queryParamMap.get('itemType') ?? '');
    this.itemsLoading.set(true);
    try {
      const [items, depts] = await Promise.all([
        this.service.getItemList(this.itemType()),
        this.service.getAuthorizedDepartments(),
      ]);
      this.items.set(items ?? []);
      this.deptTreeNodes.set(this.deptService.buildDeptTree(depts ?? []) as NzTreeNodeOptions[]);
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.itemsLoading.set(false);
    }
  }

  // ── Chọn hạng mục ────────────────────────────────────────────────────────
  async selectItem(item: PaParamItemOption): Promise<void> {
    if (!item.paramNo) return;
    this.selectedItem.set(item);
    // Đổi hạng mục thì làm mới điều kiện lọc riêng (giống JSP cũ load lại form tìm kiếm).
    this.searchEmp.set('');
    this.searchRemark.set('');
    this.searchDeptNo.set(null);
    this.searchCodeNo.set(null);
    this.searchMonth.set(new Date());
    this.pageIndex.set(1);
    await this.ensureCodeOptions(item.distinctField ?? '');
    await this.loadList();
  }

  /** Nạp danh mục chức vụ/chức danh khi cần (chỉ gọi 1 lần). */
  private async ensureCodeOptions(distinctField: string): Promise<void> {
    try {
      if (distinctField === 'POSITION_NO') {
        if (!this.dutyOptions().length) this.dutyOptions.set(await this.service.getCodeList(DUTY_PARENT_CODE));
      } else if (distinctField === DISTINCT_PERSON || distinctField === 'POST_GRADE_NO') {
        if (!this.postGradeOptions().length) {
          const lists = await Promise.all(POST_GRADE_PARENT_CODES.map((c) => this.service.getCodeList(c)));
          this.postGradeOptions.set(lists.flat());
        }
      }
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    }
  }

  // ── Tìm kiếm / phân trang ────────────────────────────────────────────────
  private buildFilter(start: number, length: number) {
    return {
      paramNo: this.selectedItem()?.paramNo ?? '',
      payMonth: toYearMonth(this.searchMonth()),
      empSearch: this.isPerson() ? this.searchEmp().trim() : '',
      remarkSearch: this.isPerson() ? this.searchRemark().trim() : '',
      deptNo: this.isPerson() ? (this.searchDeptNo() ?? '') : '',
      codeNo: this.showCodeFilter() ? (this.searchCodeNo() ?? '') : '',
      start,
      length,
    };
  }

  private async loadList(): Promise<void> {
    if (!this.selectedItem()) return;
    this.loading.set(true);
    try {
      const res = await this.service.getList(this.buildFilter((this.pageIndex() - 1) * this.pageSize(), this.pageSize()));
      const emptyAsZero = this.selectedItem()?.paramNo !== REQUIRED_VALUE_PARAM_NO;
      this.total.set(res.recordsTotal ?? 0);
      this.rows.set(
        (res.data ?? []).map((r) => ({
          ...r,
          editStartDate: parseDmy(r.startDate),
          editEndDate: parseDmy(r.endDate),
          // JSP cũ: giá trị rỗng hiển thị mặc định "0" (trừ hạng mục 52 bắt buộc nhập).
          editReturnValue: r.returnValue ?? (emptyAsZero ? '0' : ''),
          editRemark: r.remark ?? '',
        })),
      );
      this.checkedIds.set(new Set());
    } catch {
      this.rows.set([]);
      this.total.set(0);
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.loading.set(false);
    }
  }

  search(): void {
    this.pageIndex.set(1);
    this.loadList();
  }

  onPageIndexChange(index: number): void {
    this.pageIndex.set(index);
    this.loadList();
  }

  onPageSizeChange(size: number): void {
    this.pageSize.set(size);
    this.pageIndex.set(1);
    this.loadList();
  }

  // ── Chọn dòng ────────────────────────────────────────────────────────────
  isChecked(id?: number): boolean {
    return id != null && this.checkedIds().has(id);
  }

  setChecked(id: number | undefined, checked: boolean): void {
    if (id == null) return;
    const set = new Set(this.checkedIds());
    if (checked) set.add(id);
    else set.delete(id);
    this.checkedIds.set(set);
  }

  checkAll(checked: boolean): void {
    this.checkedIds.set(checked ? new Set(this.rows().map((r) => r.paramDataNo!).filter((v) => v != null)) : new Set());
  }

  /** "Chọn ngược" - đảo trạng thái tick của các dòng trên trang. */
  invertChecked(): void {
    const cur = this.checkedIds();
    this.checkedIds.set(new Set(this.rows().map((r) => r.paramDataNo!).filter((v) => v != null && !cur.has(v))));
  }

  /** Sửa ô trên bảng -> tự tick dòng (giống onChange ở JSP cũ). */
  onCellEdit<K extends 'editStartDate' | 'editEndDate' | 'editReturnValue' | 'editRemark'>(
    row: PaInputItemDataEditRow,
    field: K,
    value: PaInputItemDataEditRow[K],
  ): void {
    row[field] = value;
    this.setChecked(row.paramDataNo, true);
  }

  // ── Lưu hàng loạt ────────────────────────────────────────────────────────
  save(): void {
    const paramNo = this.selectedItem()?.paramNo;
    if (!paramNo) {
      this.message.warning(this.i18n.t('pa.inputItemData.selectItemFirst', 'Vui lòng chọn hạng mục ở bên trái trước!'));
      return;
    }
    const checked = this.rows().filter((r) => this.isChecked(r.paramDataNo));
    if (!checked.length) {
      this.message.warning(this.i18n.t('alert.message.pa.insurance.pleaseInputDataFirst', 'Xin chọn dữ liệu hạng mục nhập tay trước khi lưu!'));
      return;
    }
    for (const r of checked) {
      const err = this.validateDates(r.editStartDate, r.editEndDate);
      if (err) {
        this.message.warning(err + ` (${this.rowLabel(r)})`);
        return;
      }
      if (paramNo === REQUIRED_VALUE_PARAM_NO && !r.editReturnValue.trim()) {
        this.message.warning(this.i18n.t('pa.inputItemData.valueRequired', 'Vui lòng nhập giá trị!') + ` (${this.rowLabel(r)})`);
        return;
      }
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('alert.message.pa.insurance.confirmSubmit', 'Đồng ý lưu không?'),
      nzOnOk: async () => {
        this.saving.set(true);
        try {
          const res = await this.service.batchUpdate(
            paramNo,
            checked.map((r) => ({
              paramDataNo: r.paramDataNo!,
              startDate: formatDmy(r.editStartDate),
              endDate: formatDmy(r.editEndDate),
              returnValue: r.editReturnValue.trim(),
              remark: r.editRemark,
            })),
          );
          this.showResult(res, 'alert.message.update_success', 'Sửa thành công!', 'alert.message.update_fail', 'Sửa thất bại!');
          if (res.success) await this.loadList();
        } catch (e) {
          this.showHttpError(e, 'alert.message.update_fail', 'Sửa thất bại!');
        } finally {
          this.saving.set(false);
        }
      },
    });
  }

  /** Kiểm tra ngày bắt đầu (bắt buộc) / ngày kết thúc (>= ngày bắt đầu); trả thông báo lỗi hoặc null. */
  private validateDates(start: Date | null, end: Date | null): string | null {
    if (!start) return this.i18n.t('pa.inputItemData.startDateRequired', 'Vui lòng nhập ngày bắt đầu!');
    if (end && dayValue(end) < dayValue(start)) {
      return this.i18n.t('pa.inputItemData.endBeforeStart', 'Ngày kết thúc không được sớm hơn ngày bắt đầu!');
    }
    return null;
  }

  private rowLabel(r: PaInputItemDataRow): string {
    return this.isPerson() ? `${r.empId ?? ''} ${r.localName ?? ''}`.trim() : `${r.field1Name ?? ''} ${r.field2Name ?? ''}`.trim();
  }

  // ── Xóa ──────────────────────────────────────────────────────────────────
  deleteSelected(): void {
    const ids = Array.from(this.checkedIds());
    if (!ids.length) {
      this.message.warning(this.i18n.t('alert.message.ess.affirmApply.chooseApplyRecordFirstForBatch', 'Vui lòng chọn bản ghi trước!'));
      return;
    }
    this.confirmDelete(this.i18n.t('pa.viewPaInputItemDataList.QUEDINGYAOPILIANGSHANCHUMA.C', 'Đồng ý xóa hàng loạt không?'), ids);
  }

  deleteOne(row: PaInputItemDataRow): void {
    if (row.paramDataNo == null) return;
    this.confirmDelete(this.i18n.t('pa.viewPaInputItemDataList.SHIFOUQUEDINGYAOSHANCHU.C', 'Đồng ý xóa không?'), [row.paramDataNo]);
  }

  private confirmDelete(title: string, ids: number[]): void {
    const paramNo = this.selectedItem()?.paramNo;
    if (!paramNo) return;
    this.modal.confirm({
      nzTitle: title,
      nzOkDanger: true,
      nzOnOk: async () => {
        try {
          const res = await this.service.batchDelete(paramNo, ids);
          this.showResult(res, 'alert.message.delete_success', 'Xóa thành công!', 'alert.message.delete_fail', 'Xóa thất bại!');
          if (res.success) await this.loadList();
        } catch (e) {
          this.showHttpError(e, 'alert.message.delete_fail', 'Xóa thất bại!');
        }
      },
    });
  }

  // ── Thêm mới ─────────────────────────────────────────────────────────────
  async openAdd(): Promise<void> {
    const item = this.selectedItem();
    if (!item?.paramNo) {
      this.message.warning(this.i18n.t('pa.inputItemData.selectItemFirst', 'Vui lòng chọn hạng mục ở bên trái trước!'));
      return;
    }
    this.addEmpKeyword.set('');
    this.addPersonId.set('');
    this.addEmpInfo.set('');
    this.addField1.set(null);
    this.addField2.set(null);
    this.addReturnValue.set('');
    this.addStartDate.set(null);
    this.addEndDate.set(null);
    this.addRemark.set('');
    if (!this.isPerson()) {
      try {
        const opts = await this.service.getDistinctOptions(item.paramNo);
        this.field1Options.set(opts.field1 ?? []);
        this.field2Options.set(opts.field2 ?? []);
        this.addField1.set(this.field1Options()[0]?.fieldValue ?? null);
        this.addField2.set(this.field2Options()[0]?.fieldValue ?? null);
      } catch {
        this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
        return;
      }
    }
    this.addVisible.set(true);
  }

  /** Tra cứu nhân viên theo mã/tên - thay cho popup viewEmpForPopList dự án cũ. */
  async lookupEmployee(): Promise<void> {
    const kw = this.addEmpKeyword().trim();
    if (!kw) {
      this.message.warning(this.i18n.t('pa.inputItemData.personIdRequired', 'Vui lòng nhập mã nhân viên!'));
      return;
    }
    try {
      const list = await this.empService.searchEmployees(kw);
      if (!list.length) {
        this.addPersonId.set('');
        this.addEmpInfo.set('');
        this.message.warning(this.i18n.t('esscal.msg.empNotFound', 'Không tìm thấy thông tin nhân viên.'));
      } else if (list.length === 1) {
        this.pickEmployee(list[0]);
      } else {
        this.addEmpOptions.set(list);
        this.addEmpPickerVisible.set(true);
      }
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    }
  }

  pickEmployee(emp: EmployeeSearchResult): void {
    this.addEmpPickerVisible.set(false);
    this.addPersonId.set(emp.personId ?? '');
    this.addEmpKeyword.set(emp.empId ?? '');
    this.addEmpInfo.set([emp.empId, emp.localName, emp.deptName].filter(Boolean).join(' - '));
  }

  async submitAdd(): Promise<void> {
    const paramNo = this.selectedItem()?.paramNo ?? '';
    const value = this.addReturnValue().trim();
    if (this.isPerson() && !this.addPersonId()) {
      this.message.warning(this.i18n.t('pa.inputItemData.personIdRequired', 'Vui lòng nhập mã nhân viên!'));
      return;
    }
    if (!this.isPerson() && !this.addField1()) {
      this.message.warning(this.i18n.t('pa.inputItemData.fieldRequired', 'Vui lòng chọn giá trị phân biệt!'));
      return;
    }
    if (!value) {
      this.message.warning(this.i18n.t('pa.inputItemData.valueRequired', 'Vui lòng nhập giá trị!'));
      return;
    }
    const dateErr = this.validateDates(this.addStartDate(), this.addEndDate());
    if (dateErr) {
      this.message.warning(dateErr);
      return;
    }
    this.addSaving.set(true);
    try {
      const res = await this.service.insert({
        paramNo,
        personId: this.isPerson() ? this.addPersonId() : undefined,
        field1Value: this.isPerson() ? undefined : (this.addField1() ?? undefined),
        field2Value: this.isPerson() || !this.hasField2() ? undefined : (this.addField2() ?? undefined),
        returnValue: value,
        startDate: formatDmy(this.addStartDate()),
        endDate: formatDmy(this.addEndDate()),
        remark: this.addRemark(),
      });
      if (res.success !== false && !res.error) {
        this.message.success(this.i18n.t('alert.message.add_success', 'Thêm thành công!'));
        this.addVisible.set(false);
        await this.loadList();
      } else {
        this.message.error(res.error || res.message || this.i18n.t('alert.message.add_fail', 'Lưu thất bại!'));
      }
    } catch (e) {
      this.showHttpError(e, 'alert.message.add_fail', 'Lưu thất bại!');
    } finally {
      this.addSaving.set(false);
    }
  }

  // ── Excel ────────────────────────────────────────────────────────────────
  /** Xuất Excel theo điều kiện tìm kiếm hiện tại - port từ exportPaInputItemDataExcelIsNotNull dự án cũ. */
  async exportExcel(): Promise<void> {
    const item = this.selectedItem();
    if (!item?.paramNo) return;
    this.loading.set(true);
    try {
      const res = await this.service.getList(this.buildFilter(0, 100000));
      const data = res.data ?? [];
      if (!data.length) {
        this.message.warning(this.i18n.t('common.noData', 'Không có dữ liệu'));
        return;
      }
      const t = (k: string, f: string) => this.i18n.t(k, f);
      const header = this.isPerson()
        ? [
            t('public.title.empId', 'Mã nhân viên'),
            t('public.title.name', 'Họ tên'),
            t('public.title.deptName', 'Phòng ban'),
            t('pa.insurance.title.postGrade', 'Chức vụ'),
            t('hr.viewPersonalInfo.title.STATUS_NAME', 'Trạng thái'),
            t('common.startDate', 'Ngày bắt đầu'),
            t('common.endDate', 'Ngày kết thúc'),
            t('pa.insurance.title.dataValue', 'Giá trị'),
            t('hr.viewPromote.title.REMARK', 'Ghi chú'),
          ]
        : [
            t('pa.insurance.title.postGrade', 'Chức vụ'),
            t('common.startDate', 'Ngày bắt đầu'),
            t('common.endDate', 'Ngày kết thúc'),
            t('pa.insurance.title.dataValue', 'Giá trị'),
            t('hr.viewPromote.title.REMARK', 'Ghi chú'),
          ];
      const body = data.map((r) =>
        this.isPerson()
          ? [r.empId, r.localName, r.deptName, r.postGradeName, r.empOffice, r.startDate, r.endDate, r.returnValue, r.remark]
          : [r.field1Name, r.startDate, r.endDate, r.returnValue, r.remark],
      );
      const ws = XLSX.utils.aoa_to_sheet([header, ...body.map((cols) => cols.map((c) => c ?? ''))]);
      ws['!cols'] = header.map((_, i) => ({ wch: this.isPerson() && i === 2 ? 30 : 16 }));
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Data');
      const month = toYearMonth(this.searchMonth());
      XLSX.writeFile(wb, `${item.paramName || item.paramNo}${month ? '_' + month : ''}.xlsx`);
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.loading.set(false);
    }
  }

  openImport(): void {
    if (!this.selectedItem()?.paramNo) {
      this.message.warning(this.i18n.t('pa.inputItemData.selectItemFirst', 'Vui lòng chọn hạng mục ở bên trái trước!'));
      return;
    }
    this.importFile.set(null);
    this.importVisible.set(true);
  }

  onImportFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.importFile.set(input.files?.length ? input.files[0] : null);
  }

  async submitImport(): Promise<void> {
    const file = this.importFile();
    const item = this.selectedItem();
    if (!file || !item?.paramNo) {
      this.message.warning(this.i18n.t('pa.inputItemData.selectFile', 'Vui lòng chọn file Excel!'));
      return;
    }
    this.importing.set(true);
    try {
      const res = await this.service.importExcel(file, item.paramNo);
      this.importVisible.set(false);
      if (res.errors?.length) this.message.warning(res.message ?? '');
      // Giống dự án cũ: sau khi import mở tab kết quả để duyệt trước khi lưu chính thức.
      this.tabs.openTab(
        `/pa/salary/viewImportExcelTempPaParamList?paramNo=${encodeURIComponent(item.paramNo)}`,
        this.i18n.t('pa.inputItemData.importResultTitle', 'Kết quả nhập') + (item.paramName ? ' - ' + item.paramName : ''),
        'route',
      );
    } catch (e) {
      this.showHttpError(e, 'common.error', 'Lỗi');
    } finally {
      this.importing.set(false);
    }
  }

  // ── Tiện ích ─────────────────────────────────────────────────────────────
  private showResult(res: ActionResponse, okKey: string, okFallback: string, failKey: string, failFallback: string): void {
    if (res.success) {
      this.message.success(this.i18n.t(res.messageKey ?? okKey, res.message ?? okFallback));
    } else {
      this.message.error(this.i18n.t(res.messageKey ?? failKey, res.message ?? res.error ?? failFallback));
    }
  }

  private showHttpError(e: unknown, key: string, fallback: string): void {
    const body = (e as { error?: ActionResponse })?.error;
    if (body?.messageKey) {
      this.message.error(this.i18n.t(body.messageKey, body.message ?? fallback));
    } else {
      this.message.error(body?.error || body?.message || this.i18n.t(key, fallback));
    }
  }
}
