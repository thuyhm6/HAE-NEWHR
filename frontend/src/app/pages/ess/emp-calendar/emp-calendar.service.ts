import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export interface ArEmpCalenderDto {
  ddateStr?: string;
  ddateFormatted?: string;
  iday?: number | string;
  iweek?: number | string;
  workdayflag?: number;
  statutoryFlag?: number;
  /** GET_AR_SHIFTNO(người, ngày) */
  shiftNo?: string;
  shiftName?: string;
  /** GET_AR_DATETYPE_DETAIL(người, ngày): 1441 nghỉ cuối tuần, 1442 nghỉ lễ, 90000425 nghỉ hưởng lương */
  typeid?: string;
  typeidName?: string;
  remark?: string;
}

export interface CalendarFile {
  fileNo?: string;
  fileName?: string;
}

const CALENDAR_MONTH_URL = '/ar/attendanceSettings/api/calender/emp/month';
const CALENDAR_FILES_URL = '/ar/attendanceSettings/api/companyCalendar/files';
export const CALENDAR_FILE_DOWNLOAD_URL = '/ess/empinfo/api/files/download/';

/**
 * Lịch cá nhân - port ess/viewDept/viewEmpCalendar.jsp (viewDeptPerCtroller#addEmpShiftView +
 * EmpCalendarSerImp#getEmpCalendarViewHtmlPer dự án cũ). Backend tự lấy người đăng nhập khi không gửi personId.
 * File đính kèm: ESS_FILE APPLY_TYPE = COMPANY_CALENDAR, APPLY_NO = 11111112 (dùng lại API Lịch công ty).
 */
@Injectable({ providedIn: 'root' })
export class EmpCalendarService {
  private readonly http = inject(HttpClient);

  getMonth(year: number, month: number): Promise<ArEmpCalenderDto[]> {
    return firstValueFrom(this.http.get<ArEmpCalenderDto[]>(CALENDAR_MONTH_URL, { params: { year, month } }));
  }

  getFiles(): Promise<CalendarFile[]> {
    return firstValueFrom(this.http.get<CalendarFile[]>(CALENDAR_FILES_URL));
  }
}
