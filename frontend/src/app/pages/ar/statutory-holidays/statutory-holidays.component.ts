import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';

import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../../core/config/table-pagination.config';
import { I18nService } from '../../../i18n/i18n.service';
import {
  RestShiftOption,
  STATUTORY_HOLIDAY_TYPES,
  StatutoryHolidayRow,
  StatutoryHolidaysService,
} from './statutory-holidays.service';
import { QuickFilterComponent } from '../../../shared/quick-filter/quick-filter.component';
import { quickFilterRows } from '../../../shared/ess-list-utils';

/**
 * Ngày lễ pháp định - port từ ar/attendanceSettings/viewStatutoryHolidays.jsp,
 * addStatutoryHolidaysView.jsp, updateStatutoryHolidaysView.jsp (dự án cũ).
 * - Lọc theo năm; bảng No./Ngày/Loại/Ghi chú/Người thay đổi/Thời gian thay đổi.
 * - Thêm/Sửa: cập nhật ngày trong AR_CALENDER thành ngày lễ (tính chất ngày, ca nghỉ, ghi chú).
 * - Xóa: trả ngày về loại mặc định (không xóa dòng lịch).
 */
@Component({
  selector: 'app-statutory-holidays',
  standalone: true,
  imports: [
    QuickFilterComponent,
    FormsModule,
    NzButtonModule,
    NzCardModule,
    NzDatePickerModule,
    NzFormModule,
    NzIconModule,
    NzInputModule,
    NzModalModule,
    NzSelectModule,
    NzTableModule,
  ],
  templateUrl: './statutory-holidays.component.html',
  styleUrl: './statutory-holidays.component.scss',
})
export class StatutoryHolidaysComponent implements OnInit {
  private readonly service = inject(StatutoryHolidaysService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  protected readonly i18n = inject(I18nService);

  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;
  protected readonly typeOptions = STATUTORY_HOLIDAY_TYPES;

  /** Năm hiện tại ±10 (ait:date yearMinus/yearPlus = 10 bản cũ). */
  protected readonly years: number[] = (() => {
    const y = new Date().getFullYear();
    return Array.from({ length: 21 }, (_, i) => y - 10 + i);
  })();

  protected readonly year = signal(new Date().getFullYear());
  protected readonly loading = signal(false);
  protected readonly rows = signal<StatutoryHolidayRow[]>([]);

  /** Lọc nhanh trên dữ liệu đã tải. */
  protected readonly quickFilter = signal('');
  protected readonly filteredRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));
  protected readonly selectedDate = signal<string | null>(null);

  protected readonly restShifts = signal<RestShiftOption[]>([]);
  protected readonly editVisible = signal(false);
  protected readonly editLoading = signal(false);
  protected readonly saving = signal(false);
  protected readonly isEdit = signal(false);
  protected readonly formDate = signal<Date | null>(null);
  protected readonly formDateText = signal('');
  protected readonly formType = signal('1442');
  protected readonly formShift = signal<string | null>(null);
  protected readonly formRemark = signal('');
  protected readonly modalTitle = computed(() =>
    this.isEdit() ? this.i18n.t('common.edit', 'Sửa') : this.i18n.t('common.add', 'Thêm'),
  );

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    await this.search();
  }

  async search(): Promise<void> {
    this.loading.set(true);
    try {
      this.rows.set(await this.service.getList(this.year()));
      if (!this.rows().some((r) => r.ddate === this.selectedDate())) this.selectedDate.set(null);
    } catch {
      this.rows.set([]);
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.loading.set(false);
    }
  }

  protected updaterText(row: StatutoryHolidayRow): string {
    return [row.updaterEmpId, row.updaterName, row.updatedIp].map((v) => v ?? '').join('--');
  }

  private async ensureRestShifts(): Promise<void> {
    if (!this.restShifts().length) this.restShifts.set(await this.service.getRestShifts());
  }

  private formatDate(d: Date): string {
    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
  }

  async openAdd(): Promise<void> {
    this.editLoading.set(true);
    try {
      await this.ensureRestShifts();
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
      return;
    } finally {
      this.editLoading.set(false);
    }
    this.isEdit.set(false);
    this.formDate.set(null);
    this.formDateText.set('');
    this.formType.set('1442');
    this.formShift.set(this.restShifts()[0]?.shiftNo ?? null);
    this.formRemark.set('');
    this.editVisible.set(true);
  }

  async openEdit(ddate?: string): Promise<void> {
    const target = ddate ?? this.selectedDate();
    if (!target) {
      this.message.warning(this.i18n.t('common.selectRowRequired', 'Vui lòng chọn một bản ghi!'));
      return;
    }
    this.selectedDate.set(target);
    this.editLoading.set(true);
    try {
      const [detail] = await Promise.all([this.service.getDetail(target), this.ensureRestShifts()]);
      this.isEdit.set(true);
      this.formDate.set(null);
      this.formDateText.set(detail.ddate);
      this.formType.set(detail.typeId === '1441' ? '1441' : '1442');
      this.formShift.set(detail.shiftNo ?? this.restShifts()[0]?.shiftNo ?? null);
      this.formRemark.set(detail.remark ?? '');
      this.editVisible.set(true);
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.editLoading.set(false);
    }
  }

  closeEdit(): void {
    this.editVisible.set(false);
  }

  async save(): Promise<void> {
    const edit = this.isEdit();
    const date = this.formDate();
    const ddate = edit ? this.formDateText() : date ? this.formatDate(date) : '';
    if (!ddate) {
      this.message.warning(
        this.i18n.t('ar.alert.message.viewCompanyCalendar.datenull', 'Thời gian bắt đầu hoặc kết thúc không được trống!'),
      );
      return;
    }
    if (!this.formShift()) {
      this.message.warning(this.i18n.t('common.requiredFields', 'Vui lòng nhập đầy đủ thông tin bắt buộc'));
      return;
    }
    this.saving.set(true);
    try {
      const res = await this.service.save({
        ddate,
        typeId: this.formType(),
        shiftNo: this.formShift() as string,
        remark: this.formRemark().trim(),
        edit,
      });
      const fallback = res.success
        ? edit ? 'Sửa thành công!' : 'Thêm thành công!'
        : res.message || (edit ? 'Sửa thất bại!' : 'Lưu thất bại!');
      const text = this.i18n.t(res.messageKey ?? '', fallback);
      if (res.success) {
        this.message.success(text);
        this.editVisible.set(false);
        this.selectedDate.set(ddate);
        await this.search();
      } else {
        this.message.error(text);
      }
    } catch {
      this.message.error(this.i18n.t(edit ? 'alert.message.update_fail' : 'alert.message.add_fail', 'Lưu thất bại!'));
    } finally {
      this.saving.set(false);
    }
  }

  deleteSelected(): void {
    const ddate = this.selectedDate();
    if (!ddate) {
      this.message.warning(this.i18n.t('common.selectRowRequired', 'Vui lòng chọn một bản ghi!'));
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('common.confirmDelete', 'Bạn có chắc muốn xóa không?'),
      nzContent: ddate,
      nzOkDanger: true,
      nzOnOk: async () => {
        try {
          const res = await this.service.delete(ddate);
          const text = this.i18n.t(res.messageKey ?? '', res.success ? 'Xóa thành công!' : 'Xóa thất bại!');
          if (res.success) {
            this.message.success(text);
            this.selectedDate.set(null);
            await this.search();
          } else {
            this.message.error(text);
          }
        } catch {
          this.message.error(this.i18n.t('alert.message.delete_fail', 'Xóa thất bại!'));
        }
      },
    });
  }
}
