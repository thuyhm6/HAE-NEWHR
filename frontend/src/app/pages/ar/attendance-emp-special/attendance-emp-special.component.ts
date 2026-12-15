import { CommonModule, formatDate } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule, NzTableQueryParams } from 'ng-zorro-antd/table';

import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../../core/config/table-pagination.config';
import { I18nService } from '../../../i18n/i18n.service';
import { ArPersonalListService, SyCodeOption } from '../../ess/ar-personal-list/ar-personal-list.service';
import { EmployeeSearchResult, SstOtApplyService } from '../../ess/sst-ot-apply/sst-ot-apply.service';
import { AttendanceEmpSpecialService, EmpSpecialFilter, EmpSpecialRow, POST_GRADE_PARENT_CODES } from './attendance-emp-special.service';
import { EmpSearchInputComponent } from '../../../shared/emp-search-input/emp-search-input.component';

interface CheckableRow extends EmpSpecialRow {
  checked: boolean;
}

interface EditForm {
  id?: string;
  empId: string;
  localName: string;
  postGradeName: string;
  deptText: string;
  startDate: Date | null;
  endDate: Date | null;
  allowDays: number | null;
  usedDays: string;
}

function emptyForm(): EditForm {
  return { empId: '', localName: '', postGradeName: '', deptText: '', startDate: null, endDate: null, allowDays: null, usedDays: '' };
}

/**
 * Quản lý phép thêm cho nhân viên (Nghỉ bổ sung đặc biệt - APPLY_TYPE_CODE = 29) - port từ JSP
 * WEB-INF/view/ar/attendanceSettings/viewAttendanceEmpSpecial.jsp + dialog addAttendanceEmpSpecialView /
 * updateAttendanceEmpSpecialView (ArAttendanceEmpSpecialCtroller) dự án cũ.
 * Tra cứu theo Mã NV / Họ tên / Chức vụ; Thêm / Sửa (double-click dòng) / Xóa các dòng chọn.
 */
@Component({
  selector: 'app-attendance-emp-special',
  standalone: true,
  imports: [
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
    NzInputNumberModule,
    NzModalModule,
    NzSelectModule,
    NzTableModule,
  ],
  templateUrl: './attendance-emp-special.component.html',
  styleUrl: './attendance-emp-special.component.scss',
})
export class AttendanceEmpSpecialComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;

  private readonly service = inject(AttendanceEmpSpecialService);
  private readonly commonService = inject(ArPersonalListService);
  private readonly empService = inject(SstOtApplyService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  protected readonly i18n = inject(I18nService);

  // Bộ lọc
  protected readonly searchEmpId = signal('');
  protected readonly searchPostGradeNo = signal<string | null>(null);
  protected readonly postGradeOptions = signal<SyCodeOption[]>([]);

  // Danh sách
  protected readonly loading = signal(false);
  protected readonly rows = signal<CheckableRow[]>([]);
  protected readonly total = signal(0);
  protected readonly pageIndex = signal(1);
  protected readonly pageSize = signal(TABLE_DEFAULT_PAGE_SIZE);
  protected readonly checkAll = signal(false);
  protected readonly selectedId = signal<string | null>(null);
  private drawCounter = 0;

  // Dialog thêm / sửa
  protected readonly editVisible = signal(false);
  protected readonly editLoading = signal(false);
  protected readonly saving = signal(false);
  protected readonly form = signal<EditForm>(emptyForm());
  protected readonly empOptions = signal<EmployeeSearchResult[]>([]);
  protected readonly empSearching = signal(false);
  private empSearchTimer: ReturnType<typeof setTimeout> | undefined;

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    const lists = await Promise.all(POST_GRADE_PARENT_CODES.map((code) => this.commonService.getCodeList(code).catch(() => [])));
    this.postGradeOptions.set(lists.flat());
    await this.loadPage();
  }

  codeLabel(opt: SyCodeOption): string {
    return opt.codeName || opt.nameVi || opt.codeNo;
  }

  // ── Danh sách ───────────────────────────────────────────────────────────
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

  private buildFilter(): EmpSpecialFilter {
    return {
      empId: this.searchEmpId().trim() || undefined,
      postGradeNo: this.searchPostGradeNo() ?? undefined,
    };
  }

  async loadPage(): Promise<void> {
    this.loading.set(true);
    try {
      const start = (this.pageIndex() - 1) * this.pageSize();
      const res = await this.service.getPageList(this.buildFilter(), ++this.drawCounter, start, this.pageSize());
      if (res.error) {
        this.message.error(res.error);
      }
      this.rows.set((res.data ?? []).map((r) => ({ ...r, checked: false })));
      this.total.set(res.recordsTotal ?? 0);
      this.checkAll.set(false);
      this.selectedId.set(null);
    } catch {
      this.message.error(this.i18n.t('common.loadFail', 'Tải dữ liệu thất bại!'));
    } finally {
      this.loading.set(false);
    }
  }

  toggleCheckAll(checked: boolean): void {
    this.checkAll.set(checked);
    this.rows().forEach((r) => (r.checked = checked));
  }

  onRowCheck(): void {
    const list = this.rows();
    this.checkAll.set(list.length > 0 && list.every((r) => r.checked));
  }

  /** Số ngày đã dùng vượt số ngày được phép -> tô đỏ (giống JSP). */
  isOverUsed(row: EmpSpecialRow): boolean {
    return (Number(row.usedDays) || 0) > (Number(row.allowDays) || 0);
  }

  // ── Xóa ─────────────────────────────────────────────────────────────────
  deleteSelected(): void {
    const ids = this.rows()
      .filter((r) => r.checked)
      .map((r) => r.id);
    if (!ids.length) {
      this.message.error(this.i18n.t('ar.attendanceEmpSpecial.alert.chooseDelete', 'Vui lòng chọn dữ liệu cần xóa!'));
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
            await this.loadPage();
          } else {
            this.message.error(this.i18n.t(res.messageKey ?? 'alert.message.delete_fail', res.message || 'Xóa thất bại!'));
          }
        } catch {
          this.message.error(this.i18n.t('alert.message.delete_fail', 'Xóa thất bại!'));
        }
      },
    });
  }

  // ── Thêm / Sửa ──────────────────────────────────────────────────────────
  openAdd(): void {
    this.form.set(emptyForm());
    this.empOptions.set([]);
    this.editVisible.set(true);
  }

  /** Nút Sửa: lấy dòng đang chọn (click) hoặc dòng tick đầu tiên. */
  editSelected(): void {
    const id = this.selectedId() ?? this.rows().find((r) => r.checked)?.id;
    if (!id) {
      this.message.info(this.i18n.t('ar.viewPOtApplyInfoConfirmList.QINGXIANGOUXUANCAOZUOSHUJU.b', 'Xin chọn dữ liệu thực hiện'));
      return;
    }
    this.openEdit(id);
  }

  async openEdit(id: string): Promise<void> {
    this.selectedId.set(id);
    this.editVisible.set(true);
    this.editLoading.set(true);
    try {
      const d = await this.service.getDetail(id);
      const dept = [d.teamName, d.partName, d.cellName].filter((x) => !!x).join(' / ');
      this.form.set({
        id: d.id,
        empId: d.empId ?? '',
        localName: d.localName ?? '',
        postGradeName: d.postGradeName ?? '',
        deptText: dept,
        startDate: parseDmy(d.startDate),
        endDate: parseDmy(d.endDate),
        allowDays: d.allowDays != null && d.allowDays !== '' ? Number(d.allowDays) : null,
        usedDays: d.usedDays ?? '0',
      });
    } catch {
      this.message.error(this.i18n.t('common.loadFail', 'Tải dữ liệu thất bại!'));
      this.editVisible.set(false);
    } finally {
      this.editLoading.set(false);
    }
  }

  closeEdit(): void {
    this.editVisible.set(false);
  }

  patchForm(patch: Partial<EditForm>): void {
    this.form.update((f) => ({ ...f, ...patch }));
  }

  onEmpSearch(keyword: string): void {
    if (this.empSearchTimer) clearTimeout(this.empSearchTimer);
    const kw = keyword.trim();
    if (!kw) {
      return;
    }
    this.empSearchTimer = setTimeout(async () => {
      this.empSearching.set(true);
      try {
        this.empOptions.set(await this.empService.searchEmployees(kw));
      } catch {
        this.empOptions.set([]);
      } finally {
        this.empSearching.set(false);
      }
    }, 300);
  }

  onEmpSelected(empId: string | null): void {
    const emp = this.empOptions().find((e) => e.empId === empId);
    this.patchForm({
      empId: empId ?? '',
      localName: emp?.localName ?? '',
      postGradeName: emp?.positionName ?? '',
      deptText: emp?.deptName ?? '',
    });
  }

  async save(): Promise<void> {
    const f = this.form();
    if (!f.empId) {
      this.message.error(this.i18n.t('ar.attendanceEmpSpecial.alert.empIdRequired', 'Vui lòng chọn nhân viên!'));
      return;
    }
    if (!f.startDate) {
      this.message.error(this.i18n.t('ar.attendanceEmpSpecial.alert.startDateRequired', 'Vui lòng nhập ngày bắt đầu!'));
      return;
    }
    if (f.endDate && formatDate(f.endDate, 'yyyyMMdd', 'en-US') < formatDate(f.startDate, 'yyyyMMdd', 'en-US')) {
      this.message.error(
        this.i18n.t('ar.attendanceEmpSpecial.alert.dateInvalid', 'Ngày không hợp lệ: ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu!'),
      );
      return;
    }
    if (f.allowDays == null || f.allowDays < 0 || f.allowDays > 99999.99 || Math.round(f.allowDays * 100) !== f.allowDays * 100) {
      this.message.error(
        this.i18n.t('ar.attendanceEmpSpecial.alert.daysInvalid', 'Số ngày phép được sử dụng không hợp lệ (số >= 0, tối đa 2 chữ số thập phân)!'),
      );
      return;
    }
    this.saving.set(true);
    try {
      const res = await this.service.save({
        id: f.id,
        empId: f.empId,
        startDate: toDmy(f.startDate)!,
        endDate: toDmy(f.endDate) ?? '',
        allowDays: String(f.allowDays),
      });
      const fallback = f.id ? 'Sửa thành công!' : 'Thêm thành công!';
      if (res.success) {
        this.message.success(this.i18n.t(res.messageKey ?? '', fallback));
        this.editVisible.set(false);
        await this.loadPage();
      } else {
        this.message.error(this.i18n.t(res.messageKey ?? '', res.message || 'Lưu thất bại!'));
      }
    } catch {
      this.message.error(this.i18n.t(f.id ? 'alert.message.update_fail' : 'alert.message.add_fail', 'Lưu thất bại!'));
    } finally {
      this.saving.set(false);
    }
  }
}

function parseDmy(value?: string): Date | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value ?? '');
  return m ? new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1])) : null;
}

function toDmy(value: Date | null): string | undefined {
  return value ? formatDate(value, 'dd/MM/yyyy', 'en-US') : undefined;
}
