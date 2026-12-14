import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export interface CardApplyRow {
  applyNo?: string;
  personId?: string;
  /** DD/MM/YYYY */
  arDateStr?: string;
  itemNo?: string;
  itemName?: string;
  indoorTime?: string;
  outdoorTime?: string;
  /** DD/MM/YYYY HH24:MI */
  fromTime?: string;
  toTime?: string;
  shiftName?: string;
  shiftStartTime?: string;
  shiftEndTime?: string;
  applyReason?: string;
  affirmFlag?: string;
  affirmFlagName?: string;
  /** 1 = nhân sự duyệt, 2 = nhân sự từ chối */
  confirmFlag?: string;
}

export interface SyCodeOption {
  codeNo: string;
  codeName?: string;
  nameVi?: string;
}

export interface CardCancelResponse {
  success: boolean;
  messageKey?: string;
  error?: string;
}

/** JSP cũ chỉ hiện checkbox hủy với 3 trạng thái này. */
export const CANCELLABLE_AFFIRM_FLAGS = ['14014306', '14014307', '14014308'];

const MY_LIST_URL = '/ess/infoApplyLeave/api/myCardApply/list';
const CANCEL_URL = '/ess/infoApplyLeave/api/myCardApply/cancel';
const CODE_LIST_URL = '/sys/api/getCode/list';
const AFFIRM_FLAG_PARENT_CODE = '14014304';

/**
 * Xem đơn chấm công bất thường của chính NV - port ess/infoApplyLeave/viewApplyLeaveInfoList.jsp
 * (InfoApplyLeaveCtroller#viewApplyLeaveInfoList + delApplyLeaveInfo dự án cũ).
 */
@Injectable({ providedIn: 'root' })
export class ApplyLeaveInfoListService {
  private readonly http = inject(HttpClient);

  /** startDate/endDate dạng dd/MM/yyyy */
  getMyList(affirmFlag?: string, startDate?: string, endDate?: string): Promise<CardApplyRow[]> {
    const params: Record<string, string> = {};
    if (affirmFlag) params['affirmFlag'] = affirmFlag;
    if (startDate) params['startDate'] = startDate;
    if (endDate) params['endDate'] = endDate;
    return firstValueFrom(this.http.get<CardApplyRow[]>(MY_LIST_URL, { params }));
  }

  cancel(applyNos: string[]): Promise<CardCancelResponse> {
    return firstValueFrom(this.http.post<CardCancelResponse>(CANCEL_URL, applyNos));
  }

  getAffirmFlagOptions(): Promise<SyCodeOption[]> {
    return firstValueFrom(this.http.get<SyCodeOption[]>(CODE_LIST_URL, { params: { parentCodeNo: AFFIRM_FLAG_PARENT_CODE } }));
  }
}
