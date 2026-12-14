import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

/** Mục chọn mã + tên (ca làm, nhóm động) - xem ArEmpShiftOptionDto. */
export interface EmpShiftOption {
  code: string;
  name: string;
}

export interface EmpShiftOptions {
  shifts: EmpShiftOption[];
  dynamicGroups: EmpShiftOption[];
}

/** EMPLOYEE | DEPARTMENT | GROUP | CLASS - giống radio "group" 1..4 bản cũ. */
export type EmpShiftType = 'EMPLOYEE' | 'DEPARTMENT' | 'GROUP' | 'CLASS';

/** Xem ArEmpShiftSaveRequest. fromDate / toDate dạng dd/MM/yyyy. */
export interface EmpShiftSavePayload {
  type: EmpShiftType;
  fromDate: string;
  toDate: string;
  shiftNos: string[];
  personIds?: string[];
  deptNo?: string;
  includeSubDept?: boolean;
  dynamicGroupNo?: string;
  classShiftNo?: string;
}

export interface EmpShiftSaveResponse {
  success: boolean;
  messageKey?: string;
  message?: string;
  /** Số nhân viên đã xếp ca (không có với kiểu CLASS - bản cũ không đếm). */
  count?: number | null;
}

export interface ImportResponse {
  success: boolean;
  message?: string;
  errors?: string[];
}

const OPTIONS_URL = '/ar/attendanceMintenance/api/empShift/options';
const SAVE_URL = '/ar/attendanceMintenance/api/empShift/save';
const EXPORT_URL = '/ar/attendanceMintenance/api/empShift/export';
const IMPORT_URL = '/sy/excel/api/importTemplate';
export const IMPORT_TEMPLATE_NAME = 'AR_SCHEDULE_HAE_Template';
export const DOWNLOAD_TEMPLATE_URL = `/sy/excel/api/downloadTemplate?templateName=${IMPORT_TEMPLATE_NAME}`;
/** Mã cha SY_CODE danh mục tổ/ca (班组) - ait:SelectSyCodeByCpnyID parentNo="400223" bản cũ. */
export const CLASS_SHIFT_PARENT_CODE = '400223';

/**
 * Xếp ca nhân viên - port ar/attendanceMintenance/addEmpShiftView.jsp dự án cũ
 * (ArEmpShiftController). Import / tải mẫu dùng chung ExcelController (template AR_SCHEDULE_HAE).
 */
@Injectable({ providedIn: 'root' })
export class AddEmpShiftService {
  private readonly http = inject(HttpClient);

  getOptions(): Promise<EmpShiftOptions> {
    return firstValueFrom(this.http.get<EmpShiftOptions>(OPTIONS_URL));
  }

  save(payload: EmpShiftSavePayload): Promise<EmpShiftSaveResponse> {
    return firstValueFrom(this.http.post<EmpShiftSaveResponse>(SAVE_URL, payload));
  }

  /** Tải file .xlsx lịch xếp ca theo khoảng ngày (dd/MM/yyyy). */
  exportExcel(fromDate: string, toDate: string): Promise<Blob> {
    return firstValueFrom(
      this.http.get(EXPORT_URL, { params: { fromDate, toDate }, responseType: 'blob' }),
    );
  }

  importTemplate(file: File): Promise<ImportResponse> {
    const form = new FormData();
    form.append('templateName', IMPORT_TEMPLATE_NAME);
    form.append('file', file);
    return firstValueFrom(this.http.post<ImportResponse>(IMPORT_URL, form));
  }
}
