import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { ConfirmResponse, DataTablesResponse, toHttpParams } from '../leave-confirm/leave-confirm.service';

export interface AttendanceExConfirmRow {
  seq?: string;
  applyNo?: string;
  personId?: string;
  applyReason?: string;
  applyTime?: string;
  shiftName?: string;
  itemNo?: string;
  itemName?: string;
  arDateStr?: string;
  inTime?: string;
  outTime?: string;
  confirmFlag?: string;
  hrComment?: string;
  localName?: string;
  empId?: string;
  deptName?: string;
  postGradeName?: string;
  postFamilyName?: string;
  confirmBy?: string;
  indoorTime?: string;
  outdoorTime?: string;
}

export interface AttendanceExConfirmFilter {
  searchEmpId?: string;
  fromDate?: string;
  toDate?: string;
  deptNo?: string;
  postFamily?: string;
  empTypeCode?: string;
  confirmFlag?: string;
}

const LIST_URL = '/ess/arConfirm/api/attendanceExConfirm/list';
const CONFIRM_URL = '/ess/arConfirm/api/attendanceExConfirm/confirm';
const CONFIRM_BATCH_URL = '/ess/arConfirm/api/attendanceExConfirm/confirmBatch';

/** SY_CODE cha của Nhóm nhân viên (POST_FAMILY) - JSP cũ parentNo="14015812". */
export const POST_FAMILY_PARENT_CODE = '14015812';

/** API màn hình Xác nhận chấm công bất thường (/ess/arConfirm/viewAttendanceExConfirm) - xem EssLeaveConfirmController. */
@Injectable({ providedIn: 'root' })
export class AttendanceExConfirmService {
  private readonly http = inject(HttpClient);

  getPageList(filter: AttendanceExConfirmFilter, draw: number, start: number, length: number): Promise<DataTablesResponse<AttendanceExConfirmRow>> {
    return firstValueFrom(
      this.http.get<DataTablesResponse<AttendanceExConfirmRow>>(LIST_URL, {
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
