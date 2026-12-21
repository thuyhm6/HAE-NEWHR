import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalService } from 'ng-zorro-antd/modal';
import { NzRadioModule } from 'ng-zorro-antd/radio';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzTagModule } from 'ng-zorro-antd/tag';

import { I18nService } from '../../../i18n/i18n.service';
import { ShiftEmpPickerComponent } from '../../../shared/shift-emp-picker/shift-emp-picker.component';
import { ShiftEmpRow } from '../../../shared/shift-emp-picker/shift-emp-picker.service';
import { CALENDAR_FILE_DOWNLOAD_URL, CalendarFile, EmpCalendarService } from '../../ess/emp-calendar/emp-calendar.service';
import { CalendarOption, EmpCalendarDay, EmpCalendarMaintService } from './emp-calendar-maint.service';

/** Ca / loại ngày đang chọn trên từng ô ngày. */
interface DayEdit {
  shiftNo: string | null;
  dateType: string | null;
}

/**
 * Lịch cá nhân (có thể sửa) - port ar/attendanceMintenance/viewEmpCalendar.jsp dự án cũ.
 * - Lưới lịch CN..T7 theo kỳ công; mỗi ô: checkbox chọn ngày, số ngày (tô màu nếu là ngày nghỉ theo ca),
 *   ô chọn loại ngày và ô chọn ca (mặc định = lịch xếp ca riêng nếu có, ngược lại lịch công ty).
 * - Tháng trước / sau, chọn năm / tháng, tra cứu 1 nhân viên, "Chọn tất cả", Lưu.
 * - "Sửa cho nhiều NV": lịch không gắn nhân viên, chọn nhiều người rồi lưu cho tất cả.
 * - Danh sách file đính kèm lịch công ty.
 * - Tiện ích giao diện (mới, không đổi nghiệp vụ lưu): chọn nhanh ngày làm việc / ngày nghỉ, gán loại ngày + ca
 *   cho các ngày đã chọn, đánh dấu ô đã thay đổi, hoàn tác, đổi giá trị trong ô thì tự chọn ngày đó.
 */
@Component({
  selector: 'app-emp-calendar-maint',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NzButtonModule,
    NzCardModule,
    NzCheckboxModule,
    NzIconModule,
    NzSelectModule,
    NzRadioModule,
    NzSpinModule,
    NzTagModule,
    ShiftEmpPickerComponent,
  ],
  templateUrl: './emp-calendar-maint.component.html',
  styleUrl: './emp-calendar-maint.component.scss',
})
export class EmpCalendarMaintComponent implements OnInit {
  private readonly service = inject(EmpCalendarMaintService);
  private readonly fileService = inject(EmpCalendarService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  protected readonly i18n = inject(I18nService);

  protected readonly downloadUrl = CALENDAR_FILE_DOWNLOAD_URL;
  /** Tiêu đề thứ CN..T7 - dùng lại key adm.week.0..6. */
  protected readonly weekHeaders = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'].map((fallback, i) => ({
    key: `adm.week.${i}`,
    fallback,
  }));
  /** Ngày hôm nay dạng YYYY/MM/DD (cùng định dạng ddateStr). */
  protected readonly todayStr = (() => {
    const d = new Date();
    const pad = (n: number) => (n < 10 ? '0' : '') + n;
    return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())}`;
  })();
  protected readonly monthOptions = Array.from({ length: 12 }, (_, i) => i + 1);
  protected readonly yearOptions = (() => {
    const y = new Date().getFullYear();
    return Array.from({ length: 13 }, (_, i) => y - 10 + i);
  })();

  protected readonly year = signal(new Date().getFullYear());
  protected readonly month = signal(new Date().getMonth() + 1);
  /** Chế độ "Sửa cho nhiều NV" (NO_EMP=Y bản cũ). */
  protected readonly noEmp = signal(false);
  /** Nhân viên đang xem (chế độ 1 người) - trống = người đăng nhập. */
  protected readonly personId = signal<string | undefined>(undefined);
  protected readonly employee = signal<ShiftEmpRow | null>(null);
  /** Danh sách người được sửa (chế độ nhiều NV) - chữ đỏ, bấm để xóa. */
  protected readonly chosenEmps = signal<ShiftEmpRow[]>([]);
  protected readonly pickerVisible = signal(false);

  protected readonly shiftOptions = signal<CalendarOption[]>([]);
  protected readonly dateTypeOptions = signal<CalendarOption[]>([]);
  protected readonly days = signal<EmpCalendarDay[]>([]);
  protected readonly edits = signal<Record<string, DayEdit>>({});
  /** Giá trị ban đầu khi tải lịch - để đánh dấu ô đã thay đổi / hoàn tác. */
  private readonly originalEdits = signal<Record<string, DayEdit>>({});
  /** Giá trị gán nhanh cho các ngày đã chọn (trống = giữ nguyên). */
  protected readonly fillDateType = signal<string | null>(null);
  protected readonly fillShiftNo = signal<string | null>(null);
  protected readonly checked = signal<Set<string>>(new Set());
  protected readonly files = signal<CalendarFile[]>([]);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);

  /** Chia ngày thành các tuần (CN..T7), đệm ô trống đầu / cuối theo thứ của ngày đầu kỳ. */
  protected readonly weeks = computed<(EmpCalendarDay | null)[][]>(() => {
    const days = this.days();
    if (!days.length) {
      return [];
    }
    const cells: (EmpCalendarDay | null)[] = Array.from({ length: days[0].iweek ?? 0 }, () => null);
    cells.push(...days);
    while (cells.length % 7 !== 0) {
      cells.push(null);
    }
    const weeks: (EmpCalendarDay | null)[][] = [];
    for (let i = 0; i < cells.length; i += 7) {
      weeks.push(cells.slice(i, i + 7));
    }
    return weeks;
  });

  protected readonly allChecked = computed(() => {
    const days = this.days();
    return days.length > 0 && days.every((d) => this.checked().has(d.ddateStr));
  });

  protected readonly checkedCount = computed(() => this.days().filter((d) => this.checked().has(d.ddateStr)).length);

  protected readonly changedCount = computed(() => this.days().filter((d) => this.isChanged(d)).length);

  protected readonly isCurrentMonth = computed(() => {
    const now = new Date();
    return this.year() === now.getFullYear() && this.month() === now.getMonth() + 1;
  });

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    const [options, files] = await Promise.all([
      this.service.getOptions().catch(() => ({ shifts: [], dateTypes: [] })),
      this.fileService.getFiles().catch(() => []),
    ]);
    this.shiftOptions.set(options.shifts ?? []);
    this.dateTypeOptions.set(options.dateTypes ?? []);
    this.files.set(files ?? []);
    await this.load();
  }

  protected async load(): Promise<void> {
    this.loading.set(true);
    try {
      const res = await this.service.getMonth(this.year(), this.month(), this.personId(), this.noEmp());
      const days = res.days ?? [];
      this.employee.set(res.employee ?? null);
      // Mặc định: có lịch xếp ca riêng thì lấy ca / loại ngày của lịch đó, ngược lại lấy lịch công ty.
      const edits: Record<string, DayEdit> = {};
      days.forEach((d) => {
        const hasSchedule = !!d.scheduleShiftNo;
        edits[d.ddateStr] = {
          shiftNo: (hasSchedule ? d.scheduleShiftNo : d.shiftNo) ?? null,
          dateType: (hasSchedule ? d.scheduleTypeid : d.typeid) ?? null,
        };
      });
      this.edits.set(edits);
      this.originalEdits.set(edits);
      this.days.set(days);
      this.checked.set(new Set());
    } catch {
      this.days.set([]);
      this.message.error(this.i18n.t('common.error', 'Lỗi'));
    } finally {
      this.loading.set(false);
    }
  }

  // ── Điều hướng tháng ────────────────────────────────────────────────

  protected shiftMonth(step: -1 | 1): void {
    let y = this.year();
    let m = this.month() + step;
    if (m < 1) {
      m = 12;
      y--;
    } else if (m > 12) {
      m = 1;
      y++;
    }
    this.year.set(y);
    this.month.set(m);
    void this.load();
  }

  protected goCurrentMonth(): void {
    const now = new Date();
    this.year.set(now.getFullYear());
    this.month.set(now.getMonth() + 1);
    void this.load();
  }

  protected onYearMonthChange(): void {
    void this.load();
  }

  /** "Tìm kiếm" - bản cũ submit form về chế độ 1 nhân viên. */
  protected search(): void {
    this.noEmp.set(false);
    void this.load();
  }

  /** Nút gạt chế độ: false = 1 nhân viên (như "Tìm kiếm" bản cũ), true = "Sửa cho nhiều NV". */
  protected changeMode(multi: boolean): void {
    if (multi === this.noEmp()) {
      return;
    }
    if (multi) {
      this.switchToMultiEmp();
    } else {
      this.search();
    }
  }

  /** "Sửa cho nhiều NV". */
  protected switchToMultiEmp(): void {
    this.noEmp.set(true);
    this.chosenEmps.set([]);
    void this.load();
  }

  // ── Chọn nhân viên ──────────────────────────────────────────────────

  protected openPicker(): void {
    this.pickerVisible.set(true);
  }

  protected onPicked(rows: ShiftEmpRow[]): void {
    if (this.noEmp()) {
      const existing = new Set(this.chosenEmps().map((e) => e.personId));
      this.chosenEmps.set([...this.chosenEmps(), ...rows.filter((r) => !existing.has(r.personId))]);
      return;
    }
    // Chế độ 1 nhân viên: chọn xong tải lịch người đó.
    const emp = rows[0];
    if (emp) {
      this.personId.set(emp.personId);
      this.employee.set(emp);
      void this.load();
    }
  }

  protected removeEmp(emp: ShiftEmpRow): void {
    this.modal.confirm({
      nzTitle: this.i18n.t('hrm.alert.empinfo.Sure.delete', 'Đồng ý Xóa không?'),
      nzOnOk: () => this.chosenEmps.set(this.chosenEmps().filter((e) => e.personId !== emp.personId)),
    });
  }

  // ── Ô ngày ──────────────────────────────────────────────────────────

  protected isChecked(day: EmpCalendarDay): boolean {
    return this.checked().has(day.ddateStr);
  }

  protected toggleDay(day: EmpCalendarDay, value: boolean): void {
    const next = new Set(this.checked());
    if (value) {
      next.add(day.ddateStr);
    } else {
      next.delete(day.ddateStr);
    }
    this.checked.set(next);
  }

  protected toggleAll(value: boolean): void {
    this.checked.set(value ? new Set(this.days().map((d) => d.ddateStr)) : new Set());
  }

  /** Chọn nhanh: rest=true chọn các ngày nghỉ theo ca, false chọn ngày làm việc. */
  protected pickByRest(rest: boolean): void {
    this.checked.set(new Set(this.days().filter((d) => (d.isxiuxi === 'Y') === rest).map((d) => d.ddateStr)));
  }

  /** Gán loại ngày / ca (ô nào trống thì giữ nguyên) cho tất cả ngày đã chọn. */
  protected applyFill(): void {
    const dateType = this.fillDateType();
    const shiftNo = this.fillShiftNo();
    const next = { ...this.edits() };
    this.days()
      .filter((d) => this.checked().has(d.ddateStr))
      .forEach((d) => {
        const cur = next[d.ddateStr] ?? { shiftNo: null, dateType: null };
        next[d.ddateStr] = { dateType: dateType ?? cur.dateType, shiftNo: shiftNo ?? cur.shiftNo };
      });
    this.edits.set(next);
  }

  /** Trả các ô về giá trị lúc tải lịch. */
  protected undoChanges(): void {
    this.edits.set({ ...this.originalEdits() });
  }

  protected isChanged(day: EmpCalendarDay): boolean {
    const cur = this.edits()[day.ddateStr];
    const org = this.originalEdits()[day.ddateStr];
    return !!cur && !!org && (cur.shiftNo !== org.shiftNo || cur.dateType !== org.dateType);
  }

  protected edit(day: EmpCalendarDay): DayEdit {
    return this.edits()[day.ddateStr] ?? { shiftNo: null, dateType: null };
  }

  protected setEdit(day: EmpCalendarDay, field: keyof DayEdit, value: string | null): void {
    this.edits.set({ ...this.edits(), [day.ddateStr]: { ...this.edit(day), [field]: value } });
    // Đổi giá trị trong ô => tự chọn ngày đó để không bị bỏ sót khi Lưu.
    if (!this.isChecked(day)) {
      this.toggleDay(day, true);
    }
  }

  // ── Lưu ─────────────────────────────────────────────────────────────

  protected async save(): Promise<void> {
    const checkedDays = this.days().filter((d) => this.checked().has(d.ddateStr));
    if (!checkedDays.length) {
      this.message.error(this.i18n.t('ar.alert.message.viewCompanyCalendar.choosedate', 'Xin chọn ngày cần sửa!'));
      return;
    }
    const personIds = this.noEmp()
      ? this.chosenEmps().map((e) => e.personId)
      : [this.employee()?.personId ?? this.personId()].filter((p): p is string => !!p);
    if (!personIds.length) {
      this.message.error(this.i18n.t('ar.alert.message.addempshift.chooseperson', 'Lựa chọn nhân viên'));
      return;
    }
    this.saving.set(true);
    try {
      const res = await this.service.save({
        personIds,
        items: checkedDays.map((d) => ({
          ddateStr: d.ddateStr,
          shiftNo: this.edit(d).shiftNo ?? undefined,
          dateType: this.edit(d).dateType ?? undefined,
        })),
      });
      if (res.success) {
        this.message.success(this.i18n.t('ar.alert.message.addempshift.success', 'Lưu thành công!'));
        await this.load();
      } else {
        this.message.error(this.i18n.t('ar.viewempcalender.title.updatefail', 'Làm mới lịch cá nhân thất bại'));
      }
    } catch {
      this.message.error(this.i18n.t('ar.viewempcalender.title.updatefail', 'Làm mới lịch cá nhân thất bại'));
    } finally {
      this.saving.set(false);
    }
  }
}
