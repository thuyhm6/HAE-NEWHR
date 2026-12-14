import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export interface LeaveConfirmRow {
  applyNo?: string;
  applyTime?: string;
  personId?: string;
  dayHours?: string;
  leaveFromTime?: string;
  leaveToTime?: string;
  overDay?: string;
  overHour?: string;
  leaveReason?: string;
  leaveTypeCode?: string;
  leaveTypeCodeName?: string;
  hrComment?: string;
  applyLength?: string;
  confirmFlag?: string;
  createdBy?: string;
  createdName?: string;
  localName?: string;
  empId?: string;
  deptName?: string;
  postGradeName?: string;
  postFamilyName?: string;
  confirmBy?: string;
  shengyuVacCnt?: string;
  proofYn?: string;
  proofConfirmBy?: string;
}

export interface LeaveConfirmFilter {
  searchEmpId?: string;
  fromDate?: string;
  toDate?: string;
  deptNo?: string;
  empTypeCode?: string;
  searchLeaveTypeCode?: string;
  confirmFlag?: string;
}

export interface DataTablesResponse<T> {
  draw: number;
  recordsTotal: number;
  recordsFiltered: number;
  data: T[];
  error?: string;
}

export interface ConfirmResponse {
  success: boolean;
  error?: string;
}

const LIST_URL = '/ess/arConfirm/api/leaveConfirm/list';
const CONFIRM_URL = '/ess/arConfirm/api/leaveConfirm/confirm';
const CONFIRM_BATCH_URL = '/ess/arConfirm/api/leaveConfirm/confirmBatch';

/** Mã loại nghỉ tính theo phút (JSP cũ: LEAVE_TYPE_CODE = 141474). */
export const LEAVE_TYPE_MINUTES = '141474';
/** SY_CODE cha: loại nhân viên / loại nghỉ phép (ait:SelectSyCodeByCpnyID ở JSP cũ). */
export const EMP_TYPE_PARENT_CODE = '13864';
export const LEAVE_TYPE_PARENT_CODE = '21';

/**
 * API màn hình Xác nhận nghỉ phép (/ess/arConfirm/viewLeaveConfirmList) - xem EssLeaveConfirmController.
 */
@Injectable({ providedIn: 'root' })
export class LeaveConfirmService {
  private readonly http = inject(HttpClient);

  getPageList(filter: LeaveConfirmFilter, draw: number, start: number, length: number): Promise<DataTablesResponse<LeaveConfirmRow>> {
    return firstValueFrom(
      this.http.get<DataTablesResponse<LeaveConfirmRow>>(LIST_URL, {
        params: toHttpParams({ ...filter, draw: String(draw), start: String(start), length: String(length) }),
      }),
    );
  }

  confirmLine(applyNo: string, flag: string, hrComment: string): Promise<ConfirmResponse> {
    return firstValueFrom(this.http.post<ConfirmResponse>(CONFIRM_URL, { applyNo, flag, hrComment }));
  }

  confirmBatch(applyNos: string[], flag: string, hrComment: string): Promise<ConfirmResponse> {
    return firstValueFrom(this.http.post<ConfirmResponse>(CONFIRM_BATCH_URL, { applyNos, flag, hrComment }));
  }
}

export function toHttpParams(filter: Record<string, string | undefined>): Record<string, string> {
  const params: Record<string, string> = {};
  Object.keys(filter).forEach((key) => {
    const value = filter[key];
    if (value !== undefined && value !== null && value !== '') {
      params[key] = value;
    }
  });
  return params;
}
