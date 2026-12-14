import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzSelectModule } from 'ng-zorro-antd/select';

import { I18nService } from '../../../i18n/i18n.service';
import { ArEmpCalenderDto, CALENDAR_FILE_DOWNLOAD_URL, CalendarFile, EmpCalendarService } from './emp-calendar.service';

/** Ca nghỉ (ISXIUXI = Y trong SQL getEmpCalendarList bản cũ) */
const REST_SHIFT_NOS = ['14015838', '217887'];

interface CalendarDayCell {
  isEmpty: boolean;
  dateKey?: string;
  day?: number;
  dayOfWeek?: number;
  isToday?: boolean;
  /** Ca nghỉ (ISXIUXI) */
  isRest?: boolean;
  /** Loại ngày nghỉ (1441/1442/90000425) - hiển thị đỏ như bản cũ */
  isHoliday?: boolean;
  statusLabelKey?: string;
  statusLabelFallback?: string;
  shiftTagLabel?: string;
  remark?: string;
}

const MONTH_KEYS = [
  '01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12',
] as const;

const DAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;

/**
 * Lịch cá nhân (chỉ xem) - port ess/viewDept/viewEmpCalendar.jsp dự án cũ:
 * điều hướng tháng trước/sau + chọn tháng/năm, tự tải khi mở; mỗi ô: ngày (nổi bật nếu là ca nghỉ),
 * loại ngày theo TYPEID (Nghỉ cuối tuần / Nghỉ lễ / Nghỉ hưởng lương màu đỏ, còn lại Ngày làm việc), tên ca;
 * bên dưới là danh sách file đính kèm Lịch công ty (tải xuống).
 */
@Component({
  selector: 'app-emp-calendar',
  standalone: true,
  imports: [CommonModule, FormsModule, NzButtonModule, NzCardModule, NzIconModule, NzSelectModule],
  templateUrl: './emp-calendar.component.html',
  styleUrl: './emp-calendar.component.scss',
})
export class EmpCalendarComponent implements OnInit {
  private readonly service = inject(EmpCalendarService);
  private readonly message = inject(NzMessageService);
  protected readonly i18n = inject(I18nService);

  protected readonly year = signal(new Date().getFullYear());
  protected readonly month = signal(new Date().getMonth() + 1);
  protected readonly loading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly weeks = signal<CalendarDayCell[][]>([]);

  protected readonly monthKeys = MONTH_KEYS;
  protected readonly dayKeys = DAY_KEYS;
  protected readonly yearOptions: number[];

  protected readonly files = signal<CalendarFile[]>([]);
  protected readonly downloadUrl = CALENDAR_FILE_DOWNLOAD_URL;

  constructor() {
    const currentYear = new Date().getFullYear();
    this.yearOptions = Array.from({ length: 11 }, (_, idx) => currentYear - 5 + idx);
  }

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    void this.loadFiles();
    await this.load();
  }

  private async loadFiles(): Promise<void> {
    try {
      this.files.set((await this.service.getFiles()) ?? []);
    } catch {
      this.files.set([]);
    }
  }

  prevMonth(): void {
    let m = this.month() - 1;
    let y = this.year();
    if (m < 1) {
      m = 12;
      y -= 1;
    }
    this.month.set(m);
    this.year.set(y);
    this.load();
  }

  nextMonth(): void {
    let m = this.month() + 1;
    let y = this.year();
    if (m > 12) {
      m = 1;
      y += 1;
    }
    this.month.set(m);
    this.year.set(y);
    this.load();
  }

  async load(): Promise<void> {
    this.loading.set(true);
    this.errorMessage.set(null);
    try {
      const records = await this.service.getMonth(this.year(), this.month());
      this.weeks.set(this.buildWeeks(records ?? []));
    } catch {
      this.errorMessage.set(this.i18n.t('esscal.msg.loadError', 'Lỗi tải lịch!'));
      this.weeks.set([]);
    } finally {
      this.loading.set(false);
    }
  }

  private buildWeeks(records: ArEmpCalenderDto[]): CalendarDayCell[][] {
    if (!records.length) {
      return [];
    }

    const today = new Date();
    const todayKey = `${today.getFullYear()}/${String(today.getMonth() + 1).padStart(2, '0')}/${String(today.getDate()).padStart(2, '0')}`;

    const cells: CalendarDayCell[] = [];

    const firstKey = (records[0].ddateStr || records[0].ddateFormatted || '').replace(/-/g, '/');
    const firstParts = firstKey.split('/').map(Number);
    const firstDow = new Date(firstParts[0], firstParts[1] - 1, firstParts[2]).getDay();
    for (let i = 0; i < firstDow; i++) {
      cells.push({ isEmpty: true });
    }

    records.forEach((rec, index) => {
      const key = (rec.ddateStr || rec.ddateFormatted || '').replace(/-/g, '/');
      const parts = key.split('/').map(Number);
      const day = parts[2];
      const dow = (firstDow + index) % 7;
      const isToday = key === todayKey;
      const isRest = REST_SHIFT_NOS.includes(String(rec.shiftNo ?? ''));
      const typeId = String(rec.typeid ?? '');
      let statusLabelKey = 'ar.viewempcalender.title.gong';
      let statusLabelFallback = 'Ngày làm việc';
      if (typeId === '1441') {
        statusLabelKey = 'ar.viewempcalender.title.gongxiu';
        statusLabelFallback = 'Nghỉ cuối tuần';
      } else if (typeId === '1442') {
        statusLabelKey = 'ar.viewempcalender.title.jie';
        statusLabelFallback = 'Nghỉ lễ';
      } else if (typeId === '90000425') {
        statusLabelKey = 'ar.viewComanyCalendar.DAIXINJIA.b';
        statusLabelFallback = 'Nghỉ hưởng lương';
      }
      cells.push({
        isEmpty: false,
        dateKey: key,
        day,
        dayOfWeek: dow,
        isToday,
        isRest,
        isHoliday: statusLabelKey !== 'ar.viewempcalender.title.gong',
        statusLabelKey,
        statusLabelFallback,
        shiftTagLabel: rec.shiftName || rec.shiftNo || undefined,
        remark: rec.remark,
      });
    });

    const weeks: CalendarDayCell[][] = [];
    for (let i = 0; i < cells.length; i += 7) {
      const week = cells.slice(i, i + 7);
      while (week.length < 7) {
        week.push({ isEmpty: true });
      }
      weeks.push(week);
    }
    return weeks;
  }
}
