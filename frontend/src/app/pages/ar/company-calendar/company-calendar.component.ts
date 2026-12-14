import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzEmptyModule } from 'ng-zorro-antd/empty';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzTableModule } from 'ng-zorro-antd/table';

import { I18nService } from '../../../i18n/i18n.service';
import {
  COMPANY_CALENDAR_DATE_TYPES,
  COMPANY_CALENDAR_FILE_DOWNLOAD_URL,
  CompanyCalendarDay,
  CompanyCalendarFile,
  CompanyCalendarService,
  CompanyCalendarShift,
} from './company-calendar.service';

/** 1 ô trên lưới lịch (null = ô trống đầu/cuối tháng). */
type CalendarCell = CompanyCalendarDay | null;

/**
 * Lịch công ty - port từ ar/attendanceSettings/viewCompanyCalendar.jsp + addCompanyCalendarView.jsp (dự án cũ).
 * - Lưới tháng CN..T7, mỗi ô: ngày-tháng (đỏ nếu không phải ngày thường), Làm việc/Nghỉ ngơi, loại ngày, ca.
 * - Thêm: tạo lịch theo khoảng ngày + ca làm việc/ca nghỉ (AR_ADD_CALENDER_DATE_P, xóa dữ liệu cũ sau ngày bắt đầu).
 * - Sửa: bật chế độ chọn ngày (checkbox) rồi gán tính chất ngày + ca cho các ngày được chọn.
 * - File đính kèm lịch công ty (ESS_FILE, COMPANY_CALENDAR).
 */
@Component({
  selector: 'app-company-calendar',
  standalone: true,
  imports: [
    FormsModule,
    NzButtonModule,
    NzCardModule,
    NzCheckboxModule,
    NzDatePickerModule,
    NzEmptyModule,
    NzFormModule,
    NzIconModule,
    NzModalModule,
    NzSelectModule,
    NzSpinModule,
    NzTableModule,
  ],
  templateUrl: './company-calendar.component.html',
  styleUrl: './company-calendar.component.scss',
})
export class CompanyCalendarComponent implements OnInit {
  private readonly service = inject(CompanyCalendarService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  protected readonly i18n = inject(I18nService);

  protected readonly dateTypes = COMPANY_CALENDAR_DATE_TYPES;
  protected readonly downloadUrl = COMPANY_CALENDAR_FILE_DOWNLOAD_URL;
  protected readonly years: number[] = (() => {
    const y = new Date().getFullYear();
    return Array.from({ length: 21 }, (_, i) => y - 10 + i);
  })();
  protected readonly months = Array.from({ length: 12 }, (_, i) => i + 1);
  protected readonly weekDays = [
    { key: 'ar.viewCompanyCalendar.sun', fallback: 'CN', weekend: true },
    { key: 'ar.viewCompanyCalendar.mon', fallback: 'T2', weekend: false },
    { key: 'ar.viewCompanyCalendar.tue', fallback: 'T3', weekend: false },
    { key: 'ar.viewCompanyCalendar.wed', fallback: 'T4', weekend: false },
    { key: 'ar.viewCompanyCalendar.thu', fallback: 'T5', weekend: false },
    { key: 'ar.viewCompanyCalendar.fri', fallback: 'T6', weekend: false },
    { key: 'ar.viewCompanyCalendar.sat', fallback: 'T7', weekend: true },
  ];

  protected readonly year = signal(new Date().getFullYear());
  protected readonly month = signal(new Date().getMonth() + 1);
  protected readonly loading = signal(false);
  protected readonly days = signal<CompanyCalendarDay[]>([]);
  protected readonly todayKey = (() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  })();

  /** Chia các ngày thành từng tuần (CN đầu tuần), thêm ô trống đầu/cuối. */
  protected readonly weeks = computed<CalendarCell[][]>(() => {
    const list = this.days();
    if (!list.length) return [];
    const first = new Date(list[0].iyear, list[0].imonth - 1, list[0].iday).getDay();
    const cells: CalendarCell[] = [...Array<CalendarCell>(first).fill(null), ...list];
    while (cells.length % 7) cells.push(null);
    const rows: CalendarCell[][] = [];
    for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));
    return rows;
  });

  protected readonly shifts = signal<CompanyCalendarShift[]>([]);

  // ===== Chế độ sửa =====
  protected readonly editMode = signal(false);
  protected readonly checked = signal<ReadonlySet<string>>(new Set());
  protected readonly editType = signal('1440');
  protected readonly editShift = signal<string | null>(null);
  protected readonly updating = signal(false);

  // ===== Thêm theo khoảng ngày =====
  protected readonly addVisible = signal(false);
  protected readonly adding = signal(false);
  protected readonly addFrom = signal<Date | null>(null);
  protected readonly addTo = signal<Date | null>(null);
  protected readonly addWorkShift = signal<string | null>(null);
  protected readonly addRestShift = signal<string | null>(null);

  // ===== File đính kèm =====
  protected readonly files = signal<CompanyCalendarFile[]>([]);
  protected readonly checkedFiles = signal<ReadonlySet<string>>(new Set());
  protected readonly uploading = signal(false);

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    await Promise.all([this.search(), this.loadFiles()]);
  }

  async search(): Promise<void> {
    this.loading.set(true);
    try {
      this.days.set(await this.service.getMonth(this.year(), this.month()));
      this.checked.set(new Set());
    } catch {
      this.days.set([]);
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.loading.set(false);
    }
  }

  async prevMonth(): Promise<void> {
    if (this.month() === 1) {
      this.month.set(12);
      this.year.update((y) => y - 1);
    } else {
      this.month.update((m) => m - 1);
    }
    await this.search();
  }

  async nextMonth(): Promise<void> {
    if (this.month() === 12) {
      this.month.set(1);
      this.year.update((y) => y + 1);
    } else {
      this.month.update((m) => m + 1);
    }
    await this.search();
  }

  protected isWorkType(day: CompanyCalendarDay): boolean {
    return day.typeId === '1440';
  }

  private async ensureShifts(): Promise<void> {
    if (!this.shifts().length) this.shifts.set(await this.service.getShifts());
  }

  // ===== Sửa =====

  async toggleEdit(): Promise<void> {
    if (this.editMode()) {
      this.editMode.set(false);
      this.checked.set(new Set());
      return;
    }
    try {
      await this.ensureShifts();
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
      return;
    }
    if (!this.editShift()) this.editShift.set(this.shifts()[0]?.shiftNo ?? null);
    this.editMode.set(true);
  }

  toggleDay(day: CompanyCalendarDay): void {
    if (!this.editMode()) return;
    const next = new Set(this.checked());
    if (next.has(day.dateKey)) next.delete(day.dateKey);
    else next.add(day.dateKey);
    this.checked.set(next);
  }

  async saveEdit(): Promise<void> {
    const dates = [...this.checked()].sort();
    if (!dates.length) {
      this.message.warning(this.i18n.t('ar.alert.message.viewCompanyCalendar.choosedate', 'Xin chọn ngày cần sửa!'));
      return;
    }
    if (!this.editShift()) {
      this.message.warning(this.i18n.t('common.requiredFields', 'Vui lòng nhập đầy đủ thông tin bắt buộc'));
      return;
    }
    this.updating.set(true);
    try {
      const res = await this.service.update({ dates, typeId: this.editType(), shiftNo: this.editShift() as string });
      const text = this.i18n.t(res.messageKey ?? '', res.success ? 'Sửa thành công!' : 'Sửa thất bại!');
      if (res.success) {
        this.message.success(text);
        this.editMode.set(false);
        await this.search();
      } else {
        this.message.error(text);
      }
    } catch {
      this.message.error(this.i18n.t('alert.message.update_fail', 'Sửa thất bại!'));
    } finally {
      this.updating.set(false);
    }
  }

  // ===== Thêm =====

  async openAdd(): Promise<void> {
    try {
      await this.ensureShifts();
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
      return;
    }
    this.addFrom.set(null);
    this.addTo.set(null);
    this.addWorkShift.set(this.shifts()[0]?.shiftNo ?? null);
    this.addRestShift.set(this.shifts()[0]?.shiftNo ?? null);
    this.addVisible.set(true);
  }

  private formatDate(d: Date): string {
    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
  }

  submitAdd(): void {
    const from = this.addFrom();
    const to = this.addTo();
    if (!from || !to) {
      this.message.warning(
        this.i18n.t('ar.alert.message.viewCompanyCalendar.datenull', 'Thời gian bắt đầu hoặc kết thúc không được trống!'),
      );
      return;
    }
    const fromDay = new Date(from.getFullYear(), from.getMonth(), from.getDate());
    const toDay = new Date(to.getFullYear(), to.getMonth(), to.getDate());
    if (fromDay > toDay) {
      this.message.warning(
        this.i18n.t('ar.alert.message.viewCompanyCalendar.endafterstart', 'Thời gian kết thúc nên lớn hơn thời gian bắt đầu'),
      );
      return;
    }
    if (!this.addWorkShift() || !this.addRestShift()) {
      this.message.warning(this.i18n.t('common.requiredFields', 'Vui lòng nhập đầy đủ thông tin bắt buộc'));
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t(
        'ar.alert.message.viewCompanyCalendar.deleteall',
        'Dữ liệu cũ sau ngày bắt đầu được xóa hết, xác nhận ?',
      ),
      nzOnOk: async () => {
        this.adding.set(true);
        try {
          const res = await this.service.add({
            fromDate: this.formatDate(from),
            toDate: this.formatDate(to),
            workShift: this.addWorkShift() as string,
            restShift: this.addRestShift() as string,
          });
          const text = this.i18n.t(res.messageKey ?? '', res.success ? 'Thêm thành công!' : res.message || 'Lưu thất bại!');
          if (res.success) {
            this.message.success(text);
            this.addVisible.set(false);
            await this.search();
          } else {
            this.message.error(text);
          }
        } catch {
          this.message.error(this.i18n.t('alert.message.add_fail', 'Lưu thất bại!'));
        } finally {
          this.adding.set(false);
        }
      },
    });
  }

  // ===== File đính kèm =====

  private async loadFiles(): Promise<void> {
    try {
      this.files.set(await this.service.getFiles());
      this.checkedFiles.set(new Set());
    } catch {
      this.files.set([]);
    }
  }

  toggleFile(fileNo: string, checked: boolean): void {
    const next = new Set(this.checkedFiles());
    if (checked) next.add(fileNo);
    else next.delete(fileNo);
    this.checkedFiles.set(next);
  }

  async onFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    this.uploading.set(true);
    try {
      const res = await this.service.uploadFile(file);
      const text = this.i18n.t(res.messageKey ?? '', res.success ? 'Thêm thành công!' : res.message || 'Lưu thất bại!');
      if (res.success) {
        this.message.success(text);
        await this.loadFiles();
      } else {
        this.message.error(text);
      }
    } catch {
      this.message.error(this.i18n.t('alert.message.add_fail', 'Lưu thất bại!'));
    } finally {
      this.uploading.set(false);
    }
  }

  deleteFiles(): void {
    const fileNos = [...this.checkedFiles()];
    if (!fileNos.length) {
      this.message.warning(this.i18n.t('js.upload.msg.firstSelectDelete', 'Xin chọn file cần xóa'));
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('js.upload.msg.confirmToDelete', 'Đồng ý xóa?'),
      nzOkDanger: true,
      nzOnOk: async () => {
        try {
          const res = await this.service.deleteFiles(fileNos);
          const text = this.i18n.t(res.messageKey ?? '', res.success ? 'Xóa thành công!' : 'Xóa thất bại!');
          if (res.success) {
            this.message.success(text);
            await this.loadFiles();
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
