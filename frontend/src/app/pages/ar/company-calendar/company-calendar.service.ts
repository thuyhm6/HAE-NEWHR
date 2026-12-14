import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { SaveResponse } from '../statutory-holidays/statutory-holidays.service';

/** Dùng chung (class-calendar). */
export interface ShiftOption {
  shiftNo?: string;
  nameVi?: string;
}

/** Dùng chung (class-calendar, các màn edu). */
export interface SyCodeOption {
  codeNo: string;
  codeName?: string;
  nameVi?: string;
}

/** Dùng chung (class-calendar). */
export const COMPANY_CALENDAR_TYPE_PARENT_CODE = '1439';

/** 1 ngày trong Lịch công ty (AR_CALENDER). */
export interface CompanyCalendarDay {
  /** yyyy-MM-dd */
  dateKey: string;
  iyear: number;
  imonth: number;
  iday: number;
  iweek: number;
  workdayflag?: number;
  typeId?: string;
  typeName?: string;
  shiftNo?: string;
  shiftName?: string;
  statutoryFlag?: number;
  remark?: string;
}

export interface CompanyCalendarShift {
  shiftNo: string;
  shiftId?: string;
  shiftName?: string;
}

export interface CompanyCalendarFile {
  fileNo: string;
  fileName: string;
}

export interface CompanyCalendarBatchRequest {
  /** dd/MM/yyyy */
  fromDate: string;
  toDate: string;
  workShift: string;
  restShift: string;
}

export interface CompanyCalendarUpdateRequest {
  /** yyyy-MM-dd */
  dates: string[];
  typeId: string;
  shiftNo: string;
}

/** Tính chất ngày khi sửa lịch (1440 ngày thường, 1441 cuối tuần, 1442 ngày lễ). */
export const COMPANY_CALENDAR_DATE_TYPES: { value: string; key: string; fallback: string }[] = [
  { value: '1440', key: 'ar.viewitemparameter.title.pingshi', fallback: 'Ngày thường' },
  { value: '1441', key: 'ar.viewitemparameter.title.zhoumo', fallback: 'Cuối tuần' },
  { value: '1442', key: 'ar.viewitemparameter.title.jiejiari', fallback: 'Ngày nghỉ lễ' },
];

const BASE = '/ar/attendanceSettings/api/companyCalendar';
const MONTH_URL = `${BASE}/month`;
const SHIFTS_URL = `${BASE}/shifts`;
const ADD_URL = `${BASE}/add`;
const UPDATE_URL = `${BASE}/update`;
const FILES_URL = `${BASE}/files`;
const FILE_UPLOAD_URL = `${BASE}/files/upload`;
const FILE_DELETE_URL = `${BASE}/files/delete`;
/** Tải file ESS_FILE - dùng lại EssEmpInfoController#downloadFile. */
export const COMPANY_CALENDAR_FILE_DOWNLOAD_URL = '/ess/empinfo/api/files/download/';

/**
 * Lịch công ty - port từ ar/attendanceSettings/viewCompanyCalendar.jsp, addCompanyCalendarView.jsp (dự án cũ).
 * Backend: ArCalendarSettingController.
 */
@Injectable({ providedIn: 'root' })
export class CompanyCalendarService {
  private readonly http = inject(HttpClient);

  getMonth(year: number, month: number): Promise<CompanyCalendarDay[]> {
    return firstValueFrom(this.http.get<CompanyCalendarDay[]>(MONTH_URL, { params: { year, month } }));
  }

  getShifts(): Promise<CompanyCalendarShift[]> {
    return firstValueFrom(this.http.get<CompanyCalendarShift[]>(SHIFTS_URL));
  }

  add(payload: CompanyCalendarBatchRequest): Promise<SaveResponse> {
    return firstValueFrom(this.http.post<SaveResponse>(ADD_URL, payload));
  }

  update(payload: CompanyCalendarUpdateRequest): Promise<SaveResponse> {
    return firstValueFrom(this.http.post<SaveResponse>(UPDATE_URL, payload));
  }

  getFiles(): Promise<CompanyCalendarFile[]> {
    return firstValueFrom(this.http.get<CompanyCalendarFile[]>(FILES_URL));
  }

  uploadFile(file: File): Promise<SaveResponse> {
    const form = new FormData();
    form.append('file', file);
    return firstValueFrom(this.http.post<SaveResponse>(FILE_UPLOAD_URL, form));
  }

  deleteFiles(fileNos: string[]): Promise<SaveResponse> {
    return firstValueFrom(this.http.post<SaveResponse>(FILE_DELETE_URL, fileNos));
  }
}
