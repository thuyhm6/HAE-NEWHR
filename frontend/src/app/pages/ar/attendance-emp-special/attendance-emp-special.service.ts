import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export interface EmpSpecialRow {
  id: string;
  empId?: string;
  personId?: string;
  localName?: string;
  postGradeNo?: string;
  postGradeName?: string;
  teamName?: string;
  partName?: string;
  cellName?: string;
  /** dd/MM/yyyy */
  startDate?: string;
  /** dd/MM/yyyy */
  endDate?: string;
  allowDays?: string;
  usedDays?: string;
}

export interface EmpSpecialFilter {
  empId?: string;
  localName?: string;
  postGradeNo?: string;
}

export interface EmpSpecialSaveItem {
  id?: string;
  empId: string;
  /** dd/MM/yyyy */
  startDate: string;
  /** dd/MM/yyyy hoặc rỗng */
  endDate: string;
  allowDays: string;
}

export interface EmpSpecialResponse {
  success: boolean;
  messageKey?: string;
  message?: string;
}

export interface DataTablesResponse<T> {
  draw: number;
  recordsTotal: number;
  recordsFiltered: number;
  data: T[];
  error?: string;
}

const LIST_URL = '/ar/attendanceSettings/api/attendanceEmpSpecial/list';
const DETAIL_URL = '/ar/attendanceSettings/api/attendanceEmpSpecial/detail';
const SAVE_URL = '/ar/attendanceSettings/api/attendanceEmpSpecial/save';
const DELETE_URL = '/ar/attendanceSettings/api/attendanceEmpSpecial/delete';

/** SY_CODE cha của chức vụ (ait:SelectSyCodeCombinByCpnyID combinParentNo="14015814,14015815" ở JSP cũ). */
export const POST_GRADE_PARENT_CODES = ['14015814', '14015815'];

/** API màn hình Quản lý phép thêm cho nhân viên - xem ArAttendanceEmpSpecialController. */
@Injectable({ providedIn: 'root' })
export class AttendanceEmpSpecialService {
  private readonly http = inject(HttpClient);

  getPageList(filter: EmpSpecialFilter, draw: number, start: number, length: number): Promise<DataTablesResponse<EmpSpecialRow>> {
    const params: Record<string, string> = { draw: String(draw), start: String(start), length: String(length) };
    Object.entries(filter).forEach(([k, v]) => {
      if (v) params[k] = v;
    });
    return firstValueFrom(this.http.get<DataTablesResponse<EmpSpecialRow>>(LIST_URL, { params }));
  }

  getDetail(id: string): Promise<EmpSpecialRow> {
    return firstValueFrom(this.http.get<EmpSpecialRow>(DETAIL_URL, { params: { id } }));
  }

  save(item: EmpSpecialSaveItem): Promise<EmpSpecialResponse> {
    return firstValueFrom(this.http.post<EmpSpecialResponse>(SAVE_URL, item));
  }

  delete(ids: string[]): Promise<EmpSpecialResponse> {
    return firstValueFrom(this.http.post<EmpSpecialResponse>(DELETE_URL, { ids }));
  }
}
