import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

/** Một dòng Ngày lễ pháp định (AR_CALENDER, TYPEID = 1442 hoặc STATUTORY_FLAG = 1). */
export interface StatutoryHolidayRow {
  /** dd/MM/yyyy */
  ddate: string;
  iyear?: string;
  typeId?: string;
  typeName?: string;
  shiftNo?: string;
  shiftName?: string;
  remark?: string;
  updaterEmpId?: string;
  updaterName?: string;
  updatedIp?: string;
  /** dd/MM/yyyy HH:mm:ss */
  updateDate?: string;
}

export interface StatutoryHolidaySaveRequest {
  ddate: string;
  typeId: string;
  shiftNo: string;
  remark: string;
  edit: boolean;
}

export interface RestShiftOption {
  shiftNo: string;
  shiftName?: string;
}

/** Kết quả lưu/xóa chung (dùng lại ở class-calendar). */
export interface SaveResponse {
  success: boolean;
  messageKey?: string;
  message?: string;
  error?: string;
}

/** Tính chất ngày cho phép chọn (bản cũ: 1441 cuối tuần, 1442 ngày lễ). */
export const STATUTORY_HOLIDAY_TYPES: { value: string; key: string; fallback: string }[] = [
  { value: '1441', key: 'ar.viewitemparameter.title.zhoumo', fallback: 'Cuối tuần' },
  { value: '1442', key: 'ar.viewitemparameter.title.jiejiari', fallback: 'Ngày nghỉ lễ' },
];

const LIST_URL = '/ar/attendanceSettings/api/statutoryHoliday/list';
const DETAIL_URL = '/ar/attendanceSettings/api/statutoryHoliday/detail';
const REST_SHIFTS_URL = '/ar/attendanceSettings/api/statutoryHoliday/restShifts';
const SAVE_URL = '/ar/attendanceSettings/api/statutoryHoliday/save';
const DELETE_URL = '/ar/attendanceSettings/api/statutoryHoliday/delete';

/**
 * Ngày lễ pháp định - port từ ar/attendanceSettings/viewStatutoryHolidays.jsp (dự án cũ).
 * Backend: ArCalendarSettingController.
 */
@Injectable({ providedIn: 'root' })
export class StatutoryHolidaysService {
  private readonly http = inject(HttpClient);

  getList(year: number): Promise<StatutoryHolidayRow[]> {
    return firstValueFrom(this.http.get<StatutoryHolidayRow[]>(LIST_URL, { params: { year } }));
  }

  getDetail(ddate: string): Promise<StatutoryHolidayRow> {
    return firstValueFrom(this.http.get<StatutoryHolidayRow>(DETAIL_URL, { params: { ddate } }));
  }

  getRestShifts(): Promise<RestShiftOption[]> {
    return firstValueFrom(this.http.get<RestShiftOption[]>(REST_SHIFTS_URL));
  }

  save(payload: StatutoryHolidaySaveRequest): Promise<SaveResponse> {
    return firstValueFrom(this.http.post<SaveResponse>(SAVE_URL, payload));
  }

  delete(ddate: string): Promise<SaveResponse> {
    return firstValueFrom(this.http.post<SaveResponse>(DELETE_URL, null, { params: { ddate } }));
  }
}
