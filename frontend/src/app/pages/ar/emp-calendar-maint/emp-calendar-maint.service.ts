import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { ShiftEmpRow } from '../../../shared/shift-emp-picker/shift-emp-picker.service';
import { toHttpParams } from '../../ess/leave-confirm/leave-confirm.service';

/** Mục chọn mã + tên (ca, loại ngày) - xem ArEmpShiftOptionDto. */
export interface CalendarOption {
  code: string;
  name: string;
}

export interface EmpCalendarOptions {
  shifts: CalendarOption[];
  dateTypes: CalendarOption[];
}

/** Một ngày trong lịch - xem ArEmpCalendarDayDto. */
export interface EmpCalendarDay {
  /** YYYY/MM/DD */
  ddateStr: string;
  iyear: number;
  imonth: number;
  iday: number;
  /** 0 = Chủ nhật */
  iweek: number;
  typeid?: string;
  shiftNo?: string;
  workdayflag?: number;
  scheduleShiftNo?: string;
  scheduleTypeid?: string;
  /** Y = ngày nghỉ theo ca. */
  isxiuxi?: string;
}

export interface EmpCalendarMonth {
  employee?: ShiftEmpRow | null;
  days: EmpCalendarDay[];
}

export interface EmpCalendarSavePayload {
  personIds: string[];
  items: { ddateStr: string; shiftNo?: string; dateType?: string }[];
}

export interface EmpCalendarSaveResponse {
  success: boolean;
  messageKey?: string;
  message?: string;
}

const OPTIONS_URL = '/ar/attendanceMintenance/api/empCalendar/options';
const MONTH_URL = '/ar/attendanceMintenance/api/empCalendar/month';
const SAVE_URL = '/ar/attendanceMintenance/api/empCalendar/save';

/** Lịch cá nhân có thể sửa - port ar/attendanceMintenance/viewEmpCalendar.jsp (ArEmpShiftController). */
@Injectable({ providedIn: 'root' })
export class EmpCalendarMaintService {
  private readonly http = inject(HttpClient);

  getOptions(): Promise<EmpCalendarOptions> {
    return firstValueFrom(this.http.get<EmpCalendarOptions>(OPTIONS_URL));
  }

  getMonth(year: number, month: number, personId: string | undefined, noEmp: boolean): Promise<EmpCalendarMonth> {
    return firstValueFrom(
      this.http.get<EmpCalendarMonth>(MONTH_URL, {
        params: toHttpParams({
          year: String(year),
          month: String(month),
          personId,
          noEmp: noEmp ? 'true' : undefined,
        }),
      }),
    );
  }

  save(payload: EmpCalendarSavePayload): Promise<EmpCalendarSaveResponse> {
    return firstValueFrom(this.http.post<EmpCalendarSaveResponse>(SAVE_URL, payload));
  }
}
