import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

/** Một dòng tổng hợp (cột cố định như viewArPersonalSelfList.jsp). Giá trị là chuỗi số Oracle. */
export interface ArPersonalSelfSumRow {
  personId?: string;
  empId?: string;
  localName?: string;
  deptName?: string;
  heji?: string;
  [key: string]: string | undefined;
}

export interface ArPersonalSelfDetailRow {
  pkNo?: string;
  personId?: string;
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
  applyLength?: string;
  remark?: string;
}

const SUMMARY_URL = '/ess/viewDept/api/arPersonalSelf/summaryFixed';
const DETAIL_URL = '/ess/viewDept/api/arPersonalSelf/detail';

/**
 * Tình hình chấm công cá nhân - port ess/viewDept/viewArPersonalSelfList.jsp + viewArPersonalSingleList.jsp
 * (viewDeptPerCtroller dự án cũ). Ngày gửi API dạng dd/MM/yyyy; backend luôn lọc theo người đăng nhập.
 */
@Injectable({ providedIn: 'root' })
export class ArPersonalSelfListService {
  private readonly http = inject(HttpClient);

  getSummary(startDate?: string, endDate?: string): Promise<ArPersonalSelfSumRow[]> {
    const params: Record<string, string> = {};
    if (startDate) params['startDate'] = startDate;
    if (endDate) params['endDate'] = endDate;
    return firstValueFrom(this.http.get<ArPersonalSelfSumRow[]>(SUMMARY_URL, { params }));
  }

  getDetail(itemNo: string, startDate?: string, endDate?: string): Promise<ArPersonalSelfDetailRow[]> {
    const params: Record<string, string> = { itemNo };
    if (startDate) params['startDate'] = startDate;
    if (endDate) params['endDate'] = endDate;
    return firstValueFrom(this.http.get<ArPersonalSelfDetailRow[]>(DETAIL_URL, { params }));
  }
}
