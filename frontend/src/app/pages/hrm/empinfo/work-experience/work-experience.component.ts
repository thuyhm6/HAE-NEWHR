import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { formatDate } from '@angular/common';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzTableModule } from 'ng-zorro-antd/table';
import * as XLSX from 'xlsx';

import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../../../core/config/table-pagination.config';
import { I18nService } from '../../../../i18n/i18n.service';
import { EmpSearchInputComponent } from '../../../../shared/emp-search-input/emp-search-input.component';
import { EmpSearchRow } from '../../../../shared/emp-search-input/emp-search-input.service';
import { parseDdMmYyyy, quickFilterRows, sortByDate, sortByText, toDdMmYyyy } from '../../../../shared/ess-list-utils';
import { WorkExperienceRow, WorkExperienceSavePayload, WorkExperienceService } from './work-experience.service';

/** Form modal Thêm/Sửa. */
interface WexpForm {
  workExpNo: number | null;
  personId: string;
  empKeyword: string;
  empId: string;
  localName: string;
  cpnyName: string;
  deptName: string;
  position: string;
  startDate: Date | null;
  endDate: Date | null;
  duty: string;
  payYear: string;
  resignReason: string;
  remark: string;
}

const EMPTY_FORM: WexpForm = {
  workExpNo: null,
  personId: '',
  empKeyword: '',
  empId: '',
  localName: '',
  cpnyName: '',
  deptName: '',
  position: '',
  startDate: null,
  endDate: null,
  duty: '',
  payYear: '',
  resignReason: '',
  remark: '',
};

/**
 * Kinh nghiệm làm việc (/hrm/empinfo/viewWorkInformation) - HR_WORK_EXPERIENCE.
 * Dự án cũ không có trang danh sách này (kinh nghiệm làm việc quản lý theo từng NV ở hrm/empinfo/viewWorkInfo.jsp
 * + viewWorkExperienceInfo.jsp / updateWorkExperienceInfo.jsp / deleteWorkExpreience); tra cứu đa điều kiện theo
 * khuôn cũ là trang /hrm/empinfo/experienceSearch. Trang này giữ chức năng CRUD đã có, chuẩn hóa giao diện app-*:
 * - Lọc Mã NV/Họ tên + Tên công ty; Thêm mới (nút Thêm -> modal) / Sửa (bấm vào 1 dòng -> modal) /
 *   Xóa (tick các dòng -> nút Xóa); Lọc nhanh; phân trang; Xuất Excel.
 * - Ngày bắt đầu/kết thúc chọn bằng date-picker (gửi DD/MM/YYYY - mapper đã TO_DATE); sửa giữ nguyên các cột không
 *   có trên form (WITNESS, CELLPHONE, ...) vì câu update ghi đè toàn bộ cột.
 */
@Component({
  selector: 'app-work-experience',
  standalone: true,
  imports: [
    FormsModule,
    EmpSearchInputComponent,
    NzButtonModule,
    NzCardModule,
    NzDatePickerModule,
    NzIconModule,
    NzInputModule,
    NzModalModule,
    NzTableModule,
  ],
  templateUrl: './work-experience.component.html',
  styleUrl: './work-experience.component.scss',
})
export class WorkExperienceComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;

  private readonly service = inject(WorkExperienceService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  protected readonly i18n = inject(I18nService);

  // ----- Bộ lọc -----
  protected readonly keyword = signal('');
  protected readonly companyName = signal('');
  protected readonly quickFilter = signal('');

  // ----- Bảng -----
  protected readonly loading = signal(false);
  protected readonly rows = signal<WorkExperienceRow[]>([]);
  protected readonly filteredRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));
  /** Các dòng đã tick để Xóa (WORK_EXPER_NO). */
  protected readonly checkedNos = signal<ReadonlySet<number>>(new Set());
  protected readonly checkedCount = computed(() => this.checkedNos().size);
  private readonly visibleNos = computed(() =>
    this.filteredRows()
      .map((r) => r.workExpNo)
      .filter((n): n is number => n != null),
  );
  protected readonly allChecked = computed(() => {
    const nos = this.visibleNos();
    return nos.length > 0 && nos.every((n) => this.checkedNos().has(n));
  });
  protected readonly indeterminate = computed(() => !this.allChecked() && this.visibleNos().some((n) => this.checkedNos().has(n)));
  protected readonly deleting = signal(false);

  protected readonly sortEmpId = sortByText<WorkExperienceRow>('empId');
  protected readonly sortName = sortByText<WorkExperienceRow>('localName');
  protected readonly sortCpny = sortByText<WorkExperienceRow>('cpnyName');
  protected readonly sortDept = sortByText<WorkExperienceRow>('deptName');
  protected readonly sortPosition = sortByText<WorkExperienceRow>('position');
  protected readonly sortStart = sortByDate<WorkExperienceRow>('startDate');
  protected readonly sortEnd = sortByDate<WorkExperienceRow>('endDate');

  // ----- Modal Thêm/Sửa -----
  protected readonly editVisible = signal(false);
  protected readonly saving = signal(false);
  protected readonly form = signal<WexpForm>({ ...EMPTY_FORM });
  protected readonly isEdit = computed(() => this.form().workExpNo != null);
  /** Bản ghi gốc khi sửa - giữ các cột không có trên form. */
  private detail: WorkExperienceRow | null = null;

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
  }

  // ================= Tra cứu =================

  async search(): Promise<void> {
    this.loading.set(true);
    try {
      const list = await this.service.search(this.keyword().trim(), '', this.companyName().trim());
      this.rows.set(list ?? []);
      this.checkedNos.set(new Set());
    } catch {
      this.rows.set([]);
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.loading.set(false);
    }
  }

  protected clearFilter(): void {
    this.keyword.set('');
    this.companyName.set('');
    this.quickFilter.set('');
  }

  // ================= Thêm / Sửa =================

  protected patchForm(patch: Partial<WexpForm>): void {
    this.form.update((f) => ({ ...f, ...patch }));
  }

  protected openAdd(): void {
    this.detail = null;
    this.form.set({ ...EMPTY_FORM });
    this.editVisible.set(true);
  }

  protected isChecked(no: number | undefined): boolean {
    return no != null && this.checkedNos().has(no);
  }

  protected toggleChecked(no: number | undefined, value: boolean): void {
    if (no == null) return;
    this.checkedNos.update((s) => {
      const next = new Set(s);
      if (value) next.add(no);
      else next.delete(no);
      return next;
    });
  }

  protected toggleAll(value: boolean): void {
    this.checkedNos.update((s) => {
      const next = new Set(s);
      for (const no of this.visibleNos()) {
        if (value) next.add(no);
        else next.delete(no);
      }
      return next;
    });
  }

  protected async openEdit(workExpNo: number | undefined): Promise<void> {
    if (workExpNo == null) return;
    try {
      const d = await this.service.getById(workExpNo);
      this.detail = d;
      this.form.set({
        workExpNo: d.workExpNo ?? workExpNo,
        personId: d.personId ?? '',
        empKeyword: d.empId ?? '',
        empId: d.empId ?? '',
        localName: d.localName ?? '',
        cpnyName: d.cpnyName ?? '',
        deptName: d.deptName ?? '',
        position: d.position ?? '',
        startDate: parseDdMmYyyy(d.startDate),
        endDate: parseDdMmYyyy(d.endDate),
        duty: d.duty ?? '',
        payYear: d.payYear ?? '',
        resignReason: d.resignReason ?? '',
        remark: d.remark ?? '',
      });
      this.editVisible.set(true);
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    }
  }

  protected closeEdit(): void {
    this.editVisible.set(false);
  }

  protected onEmpKeywordChange(value: string): void {
    const f = this.form();
    this.patchForm(value === f.empId ? { empKeyword: value } : { empKeyword: value, personId: '', empId: '', localName: '' });
  }

  protected onEmpPicked(emp: EmpSearchRow): void {
    this.patchForm({ personId: emp.personId, empKeyword: emp.empId, empId: emp.empId, localName: emp.localName });
  }

  protected async save(): Promise<void> {
    const f = this.form();
    const cpnyName = f.cpnyName.trim();
    if (!f.personId || !cpnyName) {
      this.message.warning(this.i18n.t('hrm.viewWorkInformation.msg.requiredFields', 'Vui lòng chọn Nhân viên và nhập Tên công ty'));
      return;
    }
    if (f.startDate && f.endDate && f.startDate > f.endDate) {
      this.message.warning(this.i18n.t('hr.alert.message.viewPersonalInfo.checkStartEndDate', 'Thời gian bắt đầu không được muộn hơn thời gian kết thúc'));
      return;
    }
    const base: WorkExperienceRow = { ...(this.detail ?? {}) };
    delete base.empId;
    delete base.localName;
    const payload: WorkExperienceSavePayload = {
      ...base,
      workExpNo: f.workExpNo ?? undefined,
      personId: f.personId,
      cpnyName,
      deptName: f.deptName.trim() || undefined,
      position: f.position.trim() || undefined,
      startDate: toDdMmYyyy(f.startDate),
      endDate: toDdMmYyyy(f.endDate),
      duty: f.duty.trim() || undefined,
      payYear: f.payYear.trim() || undefined,
      resignReason: f.resignReason.trim() || undefined,
      remark: f.remark.trim() || undefined,
    };
    this.saving.set(true);
    try {
      const res = await this.service.save(payload);
      if (res.error) {
        this.message.error(res.error);
        return;
      }
      this.message.success(res.message || this.i18n.t('common.saveSuccess', 'Lưu thành công'));
      this.editVisible.set(false);
      await this.search();
    } catch {
      this.message.error(this.i18n.t('common.saveFailed', 'Lưu thất bại.'));
    } finally {
      this.saving.set(false);
    }
  }

  // ================= Xóa =================

  /** Xóa các dòng đã tick (API cũ xóa từng bản ghi - gọi lần lượt). */
  protected deleteChecked(): void {
    const nos = [...this.checkedNos()];
    if (!nos.length) {
      this.message.warning(this.i18n.t('eis.msg.selectToDelete', 'Vui lòng tick chọn dòng cần xóa.'));
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('common.confirmDelete', 'Bạn có chắc muốn xóa không?'),
      nzContent: `${this.i18n.t('eis.msg.selectedCount', 'Số dòng đã chọn')}: ${nos.length}`,
      nzOkDanger: true,
      nzOnOk: async () => {
        this.deleting.set(true);
        try {
          for (const no of nos) {
            const res = await this.service.delete(no);
            if (res.error) {
              this.message.error(res.error);
              await this.search();
              return;
            }
          }
          this.message.success(this.i18n.t('common.deleteSuccess', 'Xóa thành công!'));
          await this.search();
        } catch {
          this.message.error(this.i18n.t('common.deleteFailed', 'Xóa thất bại.'));
          await this.search();
        } finally {
          this.deleting.set(false);
        }
      },
    });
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
      t('hrm.empinfo.empid', 'Mã nhân viên'),
      t('hrm.empinfo.name', 'Họ tên'),
      t('hrm.empinfo.COMPANY_NAME', 'Tên công ty'),
      t('hrm.viewWorkInformation.title.deptName', 'Bộ phận'),
      t('hrm.viewWorkInformation.title.position', 'Vị trí'),
      t('hr.viewTranslate.title.PUBLIC_START_DATE', 'Ngày bắt đầu'),
      t('hr.viewTranslate.title.PUBLIC_END_DATE', 'Ngày kết thúc'),
      t('hrm.viewWorkInformation.title.duty', 'Nhiệm vụ'),
      t('hrm.viewWorkInformation.title.resignReason', 'Lý do nghỉ'),
      t('hrm.viewWorkInformation.title.payYear', 'Mức lương'),
      t('common.remark', 'Ghi chú'),
    ];
    const data = list.map((r, i) => [
      i + 1,
      r.empId ?? '',
      r.localName ?? '',
      r.cpnyName ?? '',
      r.deptName ?? '',
      r.position ?? '',
      r.startDate ?? '',
      r.endDate ?? '',
      r.duty ?? '',
      r.resignReason ?? '',
      r.payYear ?? '',
      r.remark ?? '',
    ]);
    const ws = XLSX.utils.aoa_to_sheet([header, ...data]);
    ws['!cols'] = [6, 12, 22, 28, 20, 20, 12, 12, 30, 24, 14, 30].map((wch) => ({ wch }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'WorkExperience');
    XLSX.writeFile(wb, `WorkExperience_${formatDate(new Date(), 'yyyyMMddHHmm', 'en-US')}.xlsx`);
  }
}
