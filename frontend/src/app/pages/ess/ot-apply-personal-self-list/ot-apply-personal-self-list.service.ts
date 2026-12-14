import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

/** Tổng giờ tăng ca theo loại ngày (viewOtApplyPersonalSelfList.jsp). */
export interface OtApplyPersonalSelfSumRow {
  personId?: string;
  empId?: string;
  localName?: string;
  otTotal?: string;
  weekdayOtTotal?: string;
  saturdayOtTotal?: string;
  weekendOtTotal?: string;
  holidayOtTotal?: string;
}

export interface OtApplyPersonalSelfDetailRow {
  pkNo?: string;
  empId?: string;
  localName?: string;
  shiftName?: string;
  shiftStartTime?: string;
  shiftEndTime?: string;
  arDateStr?: string;
  itemNo?: string;
  itemName?: string;
  indoorTime?: string;
  outdoorTime?: string;
  fromTimeStr?: string;
  toTimeStr?: string;
  quantity?: string;
  remark?: string;
}

const SUMMARY_URL = '/ess/viewDept/api/otApplyPersonalSelf/summaryFixed';
const DETAIL_URL = '/ess/viewDept/api/otApplyPersonalSelf/detail';

/**
 * Tình hình tăng ca cá nhân - port ess/viewDept/viewOtApplyPersonalSelfList.jsp + viewOtApplySingleList.jsp
 * (viewDeptPerCtroller dự án cũ). Ngày gửi API dạng dd/MM/yyyy; backend luôn lọc theo người đăng nhập.
 */
@Injectable({ providedIn: 'root' })
export class OtApplyPersonalSelfListService {
  private readonly http = inject(HttpClient);

  getSummary(startDate: string, endDate: string): Promise<OtApplyPersonalSelfSumRow[]> {
    return firstValueFrom(this.http.get<OtApplyPersonalSelfSumRow[]>(SUMMARY_URL, { params: { startDate, endDate } }));
  }

  /** itemNos: danh sách mã tăng ca cách nhau dấu phẩy */
  getDetail(itemNos: string, startDate: string, endDate: string): Promise<OtApplyPersonalSelfDetailRow[]> {
    return firstValueFrom(
      this.http.get<OtApplyPersonalSelfDetailRow[]>(DETAIL_URL, { params: { itemNo: itemNos, startDate, endDate } }),
    );
  }
}
