import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { ConfirmResponse, DataTablesResponse, toHttpParams } from '../leave-confirm/leave-confirm.service';

export interface OtConfirmRow {
  applyNo?: string;
  personId?: string;
  applyTime?: string;
  otTypeCode?: string;
  otTypeCodeName?: string;
  otApplyHour?: string;
  applyOtDate?: string;
  otFromDate?: string;
  otToDate?: string;
  confirmFlag?: string;
  applyOtRemark?: string;
  hrComment?: string;
  localName?: string;
  empId?: string;
  otOver?: string;
  deptName?: string;
  postGradeName?: string;
  postFamilyName?: string;
  confirmBy?: string;
  otTotail?: string;
}

export interface OtConfirmFilter {
  searchEmpId?: string;
  deptNo?: string;
  empOffice?: string;
  searchOtTypeCode?: string;
  searchOtOver?: string;
  fromDate?: string;
  toDate?: string;
  confirmFlag?: string;
}

const LIST_URL = '/ess/arConfirm/api/otConfirm/list';
const CONFIRM_URL = '/ess/arConfirm/api/otConfirm/confirm';
const CONFIRM_BATCH_URL = '/ess/arConfirm/api/otConfirm/confirmBatch';

/** SY_CODE cha: hình thức tăng ca / trạng thái nhân viên (JSP cũ parentNo="31" / "1372"). */
export const OT_TYPE_PARENT_CODE = '31';
export const EMP_OFFICE_PARENT_CODE = '1372';

/** API màn hình Xác nhận tăng ca (/ess/arConfirm/viewPOtApplyInfoConfirmList) - xem EssOtConfirmController. */
@Injectable({ providedIn: 'root' })
export class OtConfirmService {
  private readonly http = inject(HttpClient);

  getPageList(filter: OtConfirmFilter, draw: number, start: number, length: number): Promise<DataTablesResponse<OtConfirmRow>> {
    return firstValueFrom(
      this.http.get<DataTablesResponse<OtConfirmRow>>(LIST_URL, {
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
