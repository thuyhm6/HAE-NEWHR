import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzTreeNodeOptions } from 'ng-zorro-antd/core/tree';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import * as XLSX from 'xlsx';

import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../../../core/config/table-pagination.config';
import { I18nService } from '../../../../i18n/i18n.service';
import { EmpSearchInputComponent } from '../../../../shared/emp-search-input/emp-search-input.component';
import { EmpSearchRow } from '../../../../shared/emp-search-input/emp-search-input.service';
import {
  buildDeptTreeNodes,
  parseDdMmYyyy,
  quickFilterRows,
  sortByDate,
  sortByText,
  toDdMmYyyy,
} from '../../../../shared/ess-list-utils';
import { ArPersonalListService } from '../../../ess/ar-personal-list/ar-personal-list.service';
import { AttendanceExForBatchService, SyCodeOption } from '../../../ess/attendance-ex-for-batch/attendance-ex-for-batch.service';
import {
  TEI_INFOR_DIS_PARENT_CODE,
  TempEmpInfoListService,
  TempEmpInfoRow,
  TempEmpInfoSaveItem,
} from './temp-emp-info-list.service';
import { DeptTreeSelectComponent } from '../../../../shared/dept-tree-select/dept-tree-select.component';

/** Form modal Thêm/Sửa (addTempEmpInfoList.jsp / updateTempEmpInfo.jsp bản cũ). */
interface TeiForm {
  specialNo: string;
  personId: string;
  empKeyword: string;
  empId: string;
  localName: string;
  deptName: string;
  inforDisCode: string | null;
  startDate: Date | null;
  endDate: Date | null;
  specialContent: string;
}

const EMPTY_FORM: TeiForm = {
  specialNo: '',
  personId: '',
  empKeyword: '',
  empId: '',
  localName: '',
  deptName: '',
  inforDisCode: null,
  startDate: null,
  endDate: null,
  specialContent: '',
};

/**
 * Sự việc đặc biệt (/hrm/empinfo/viewTempEmpInfoList) - port hrm/empinfo/viewTempEmpInfoList.jsp
 * (+ addTempEmpInfoList.jsp, updateTempEmpInfo.jsp) dự án cũ, giữ nguyên chức năng:
 * - Lọc: Mã NV/Họ tên, Phòng ban (gồm phòng ban con), Phân loại (SY_CODE 14014361), Thời gian từ~đến
 *   (so với ngày kết thúc; để trống cả 2 = bản ghi còn hiệu lực hôm nay). Mở trang chưa tải dữ liệu, bấm Tra cứu mới tải.
 * - Thêm (chọn NV, phân loại bắt buộc, ngày bắt đầu/kết thúc, nội dung, file đính kèm), Xóa nhiều dòng (checkbox,
 *   xóa mềm), Sửa dòng đang chọn (bấm vào dòng), Xuất Excel, Lọc nhanh, sắp xếp cột như DataTables bản cũ.
 * - Xuất Excel: bản cũ gọi autoExcel SQL_SEQMEAN=24 không kèm điều kiện; ở đây xuất .xlsx các dòng đang hiển thị
 *   (đúng cột của bảng) theo tiền lệ các trang đã port.
 */
@Component({
  selector: 'app-temp-emp-info-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    EmpSearchInputComponent,
    NzButtonModule,
    NzCardModule,
    NzCheckboxModule,
    NzDatePickerModule,
    NzIconModule,
    NzInputModule,
    NzModalModule,
    NzSelectModule,
    NzTableModule,
    DeptTreeSelectComponent,
  ],
  templateUrl: './temp-emp-info-list.component.html',
  styleUrl: './temp-emp-info-list.component.scss',
})
export class TempEmpInfoListComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;

  private readonly service = inject(TempEmpInfoListService);
  private readonly deptService = inject(ArPersonalListService);
  private readonly codeService = inject(AttendanceExForBatchService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  protected readonly i18n = inject(I18nService);

  // ----- Bộ lọc -----
  protected readonly keyword = signal('');
  protected readonly deptNo = signal<string | null>(null);
  protected readonly inforDisCode = signal<string | null>(null);
  protected readonly startDate = signal<Date | null>(null);
  protected readonly endDate = signal<Date | null>(null);
  protected readonly quickFilter = signal('');

  protected readonly deptTreeNodes = signal<NzTreeNodeOptions[]>([]);
  protected readonly inforDisOptions = signal<SyCodeOption[]>([]);

  // ----- Bảng -----
  protected readonly loading = signal(false);
  protected readonly rows = signal<TempEmpInfoRow[]>([]);
  protected readonly filteredRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));
  protected readonly checkedIds = signal<Set<string>>(new Set());
  protected readonly selectedId = signal<string | null>(null);
  protected readonly allChecked = computed(() => {
    const list = this.filteredRows();
    return list.length > 0 && list.every((r) => this.checkedIds().has(r.specialNo));
  });
  protected readonly someChecked = computed(() => !this.allChecked() && this.filteredRows().some((r) => this.checkedIds().has(r.specialNo)));

  protected readonly sortEmpId = sortByText<TempEmpInfoRow>('empId');
  protected readonly sortName = sortByText<TempEmpInfoRow>('localName');
  protected readonly sortDept = sortByText<TempEmpInfoRow>('deptName');
  protected readonly sortGrade = sortByText<TempEmpInfoRow>('postGradeName');
  protected readonly sortInforDis = sortByText<TempEmpInfoRow>('inforDisCodeName');
  protected readonly sortStart = sortByDate<TempEmpInfoRow>('startDate');
  protected readonly sortEnd = sortByDate<TempEmpInfoRow>('endDate');
  protected readonly sortContent = sortByText<TempEmpInfoRow>('specialContent');
  protected readonly sortCreatedBy = sortByText<TempEmpInfoRow>('createdBy');
  protected readonly sortCreateDate = sortByDate<TempEmpInfoRow>('createDate');
  protected readonly sortUpdatedBy = sortByText<TempEmpInfoRow>('updatedBy');
  protected readonly sortUpdateDate = sortByDate<TempEmpInfoRow>('updateDate');

  // ----- Modal Thêm/Sửa -----
  protected readonly editVisible = signal(false);
  protected readonly saving = signal(false);
  protected readonly form = signal<TeiForm>({ ...EMPTY_FORM });
  protected readonly isEdit = computed(() => !!this.form().specialNo);
  /** File đính kèm khi thêm mới (bản cũ: bảng fileTable + nút Thêm/Xóa). */
  protected readonly files = signal<File[]>([]);
  protected readonly checkedFiles = signal<Set<number>>(new Set());

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    try {
      const [depts, codes] = await Promise.all([
        this.deptService.getAuthorizedDepartments(),
        this.codeService.getCodeList(TEI_INFOR_DIS_PARENT_CODE),
      ]);
      this.deptTreeNodes.set(buildDeptTreeNodes(depts) as NzTreeNodeOptions[]);
      this.inforDisOptions.set(codes ?? []);
    } catch {
      // Danh mục lỗi không chặn tra cứu.
    }
  }

  protected codeLabel(opt: SyCodeOption): string {
    return opt.codeName || opt.nameVi || opt.codeNo;
  }

  // ================= Tra cứu =================

  async search(): Promise<void> {
    this.loading.set(true);
    try {
      const list = await this.service.getList({
        keyword: this.keyword().trim() || undefined,
        deptNo: this.deptNo() || undefined,
        inforDisCode: this.inforDisCode() || undefined,
        startDate: toDdMmYyyy(this.startDate()),
        endDate: toDdMmYyyy(this.endDate()),
      });
      this.rows.set(list ?? []);
      this.checkedIds.set(new Set());
      this.selectedId.set(null);
    } catch {
      this.rows.set([]);
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.loading.set(false);
    }
  }

  // ================= Chọn dòng =================

  protected isChecked(row: TempEmpInfoRow): boolean {
    return this.checkedIds().has(row.specialNo);
  }

  protected toggleRow(row: TempEmpInfoRow, checked: boolean): void {
    const next = new Set(this.checkedIds());
    if (checked) next.add(row.specialNo);
    else next.delete(row.specialNo);
    this.checkedIds.set(next);
  }

  protected toggleAll(checked: boolean): void {
    const next = new Set(this.checkedIds());
    this.filteredRows().forEach((r) => (checked ? next.add(r.specialNo) : next.delete(r.specialNo)));
    this.checkedIds.set(next);
  }

  // ================= Xóa =================

  protected deleteChecked(): void {
    const ids = [...this.checkedIds()];
    if (!ids.length) {
      this.message.warning(this.i18n.t('ar.alert.message.viewArAnnualStandard.choosedelete', 'Xin chọn thông tin trước khi xóa!'));
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('button.delete.sure', 'Đồng ý xóa không?'),
      nzOkDanger: true,
      nzOnOk: async () => {
        try {
          const res = await this.service.delete(ids);
          if (res.success) {
            this.message.success(this.i18n.t(res.messageKey ?? 'alert.message.delete_success', 'Xóa thành công!'));
            await this.search();
          } else {
            this.message.error(res.message || this.i18n.t(res.messageKey ?? 'alert.message.delete_fail', 'Xóa thất bại!'));
          }
        } catch {
          this.message.error(this.i18n.t('alert.message.delete_fail', 'Xóa thất bại!'));
        }
      },
    });
  }

  // ================= Thêm / Sửa =================

  protected openAdd(): void {
    this.form.set({ ...EMPTY_FORM });
    this.files.set([]);
    this.checkedFiles.set(new Set());
    this.editVisible.set(true);
  }

  /** Nút Sửa: dòng đang chọn (bấm vào dòng, như target="SPECIAL_NO" bản cũ); không có thì lấy dòng tick duy nhất. */
  protected async openEditSelected(): Promise<void> {
    const checked = [...this.checkedIds()];
    const id = this.selectedId() ?? (checked.length === 1 ? checked[0] : null);
    if (!id) {
      this.message.warning(this.i18n.t('hr.alert.message.viewPersonalInfo.checkBoxForChecked.xiugai', 'Xin chọn thông tin trước khi sửa'));
      return;
    }
    await this.openEdit(id);
  }

  protected async openEdit(specialNo: string): Promise<void> {
    try {
      const res = await this.service.getDetail(specialNo);
      const d = res.data;
      if (!res.success || !d) {
        this.message.error(res.message || this.i18n.t('ess.message.NOT_FOUND_DATA', 'Không tìm thấy dữ liệu!'));
        return;
      }
      this.form.set({
        specialNo: d.specialNo,
        personId: d.personId ?? '',
        empKeyword: d.empId ?? '',
        empId: d.empId ?? '',
        localName: d.localName ?? '',
        deptName: d.deptName ?? '',
        inforDisCode: d.inforDisCode ?? null,
        startDate: parseDdMmYyyy(d.startDate),
        endDate: parseDdMmYyyy(d.endDate),
        specialContent: d.specialContent ?? '',
      });
      this.files.set([]);
      this.editVisible.set(true);
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    }
  }

  protected closeEdit(): void {
    if (!this.saving()) this.editVisible.set(false);
  }

  protected patchForm(patch: Partial<TeiForm>): void {
    this.form.update((f) => ({ ...f, ...patch }));
  }

  /** Gõ lại ô nhân viên thì bỏ nhân viên đã chọn (bắt buộc chọn qua kính lúp như "Tìm kiếm" bản cũ). */
  protected onEmpKeywordChange(value: string): void {
    const f = this.form();
    this.patchForm(value === f.empId ? { empKeyword: value } : { empKeyword: value, personId: '', empId: '', localName: '', deptName: '' });
  }

  protected onEmpPicked(emp: EmpSearchRow): void {
    this.patchForm({
      personId: emp.personId,
      empKeyword: emp.empId,
      empId: emp.empId,
      localName: emp.localName,
      deptName: emp.deptName ?? '',
    });
  }

  protected onFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const picked = input.files ? Array.from(input.files) : [];
    if (picked.length) this.files.update((list) => [...list, ...picked]);
    input.value = '';
  }

  protected toggleFile(index: number, checked: boolean): void {
    const next = new Set(this.checkedFiles());
    if (checked) next.add(index);
    else next.delete(index);
    this.checkedFiles.set(next);
  }

  protected removeCheckedFiles(): void {
    const checked = this.checkedFiles();
    this.files.update((list) => list.filter((_, i) => !checked.has(i)));
    this.checkedFiles.set(new Set());
  }

  async save(): Promise<void> {
    const f = this.form();
    if (!f.personId) {
      this.message.error(this.i18n.t('ar.viewarcardrecord.title.empidnotnull', 'Mã nhân viên không được trống!'));
      return;
    }
    if (!f.inforDisCode) {
      this.message.error(this.i18n.t('hrm.empinfo.classify_notcompleted', 'Vui lòng chọn phân loại'));
      return;
    }
    const item: TempEmpInfoSaveItem = {
      specialNo: f.specialNo || undefined,
      personId: f.personId,
      inforDisCode: f.inforDisCode,
      startDate: toDdMmYyyy(f.startDate),
      endDate: toDdMmYyyy(f.endDate),
      specialContent: f.specialContent.trim() || undefined,
    };
    this.saving.set(true);
    try {
      const res = await this.service.save(item);
      if (!res.success || !res.specialNo) {
        this.message.error(res.message || this.i18n.t(res.messageKey ?? 'alert.message.add_fail', 'Lưu thất bại!'));
        return;
      }
      // File đính kèm chỉ có ở form Thêm như bản cũ.
      let fileFailed = 0;
      if (!f.specialNo) {
        for (const file of this.files()) {
          try {
            const up = await this.service.uploadFile(res.specialNo, file);
            if (!up.success) fileFailed++;
          } catch {
            fileFailed++;
          }
        }
      }
      if (fileFailed) {
        this.message.warning(`${this.i18n.t('hrm.recruitManage.ATTACHED_FILE', 'Chèn file')}: ${this.i18n.t('alert.message.add_fail', 'Lưu thất bại!')} (${fileFailed})`);
      }
      this.message.success(this.i18n.t(res.messageKey ?? 'alert.message.add_success', 'Thêm thành công!'));
      this.editVisible.set(false);
      await this.search();
    } catch {
      this.message.error(this.i18n.t('alert.message.add_fail', 'Lưu thất bại!'));
    } finally {
      this.saving.set(false);
    }
  }

  // ================= Xuất Excel =================

  protected exportExcel(): void {
    const list = this.filteredRows();
    if (!list.length) {
      this.message.warning(this.i18n.t('common.noData', 'Không có dữ liệu'));
      return;
    }
    const t = (k: string, f: string) => this.i18n.t(k, f);
    const header = [
      'No.',
      t('public.title.empId', 'Mã nhân viên'),
      t('public.title.name', 'Họ tên'),
      t('public.title.deptName', 'Phòng ban'),
      t('ess.infoApply.Rank', 'Chức vụ'),
      t('inct.salesman.classify', 'Phân loại'),
      t('ar.viewcycle.title.kaishiri', 'Ngày bắt đầu'),
      t('ar.viewcycle.title.jieshuri', 'Ngày kết thúc'),
      t('hrm.contract.content', 'Nội dung'),
      t('ar.viewattendencekeeper.title.chuangjianzhe', 'Người tạo'),
      t('ar.viewattendencekeeper.title.chuangjianriqi', 'Ngày tạo'),
      t('hrm.empinfo.UPDATED_BY', 'Người thay đổi'),
      t('hrm.empinfo.UPDATE_DATE', 'Thời gian thay đổi'),
    ];
    const data = list.map((r, i) => [
      i + 1,
      r.empId ?? '',
      r.localName ?? '',
      r.deptName ?? '',
      r.postGradeName ?? '',
      r.inforDisCodeName ?? '',
      r.startDate ?? '',
      r.endDate ?? '',
      r.specialContent ?? '',
      r.createdBy ?? '',
      r.createDate ?? '',
      r.updatedBy ?? '',
      r.updateDate ?? '',
    ]);
    const ws = XLSX.utils.aoa_to_sheet([header, ...data]);
    ws['!cols'] = [6, 12, 22, 24, 14, 16, 12, 12, 40, 20, 20, 20, 20].map((wch) => ({ wch }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'TempEmpInfo');
    XLSX.writeFile(wb, 'TempEmpInfoList.xlsx');
  }
}
