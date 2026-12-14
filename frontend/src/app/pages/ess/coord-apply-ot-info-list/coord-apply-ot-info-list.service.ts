import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { toHttpParams } from '../leave-confirm/leave-confirm.service';

export interface CoordApplyOtInfoRow {
  empId?: string;
  localName?: string;
  deptName?: string;
  postGradeName?: string;
  /** DD/MM/YYYY */
  arDateStr?: string;
  /** 0 = Chủ nhật ... 6 = Thứ 7 (AR_CALENDER.IWEEK) */
  iweek?: string;
  shiftName?: string;
  shiftStartTime?: string;
  shiftEndTime?: string;
  indoorTime?: string;
  outdoorTime?: string;
  /** DD/MM/YYYY HH24:MI */
  fromDate?: string;
  toTime?: string;
  itemName?: string;
  quantity?: string;
}

/** Ngày dạng yyyy/MM/dd; nhiều giá trị nối bằng dấu phẩy. */
export interface CoordApplyOtInfoFilter {
  keyword?: string;
  deptNos?: string;
  startDate?: string;
  endDate?: string;
  postFamilies?: string;
  otTypeCode?: string;
  shiftName?: string;
  empTypeCode?: string;
  empOffice?: string;
}

const LIST_URL = '/ess/infoApply/api/coordOt/fullList';
const SHIFT_NAMES_URL = '/ess/infoApply/api/coordOt/shiftNames';

/** Mã cha SY_CODE dùng cho bộ lọc - giống JSP cũ. */
export const OT_TYPE_PARENT_CODE = '31';
export const EMP_TYPE_PARENT_CODE = '13864';
export const EMP_OFFICE_PARENT_CODE = '15118';

/**
 * Tra cứu tăng ca (nội vụ) - port từ ess/infoApply/viewCoordApplyOtInfoList.jsp.
 * Xem EssInfoApplyController#getCoordApplyOtFullList. Trả toàn bộ danh sách (bản cũ phân trang
 * phía client bằng DataTables).
 */
@Injectable({ providedIn: 'root' })
export class CoordApplyOtInfoListService {
  private readonly http = inject(HttpClient);

  getList(filter: CoordApplyOtInfoFilter): Promise<CoordApplyOtInfoRow[]> {
    return firstValueFrom(this.http.get<CoordApplyOtInfoRow[]>(LIST_URL, { params: toHttpParams({ ...filter }) }));
  }

  /** Danh sách tên ca cho bộ lọc "Ca" (bản cũ lọc theo tên ca, không theo mã). */
  getShiftNames(): Promise<string[]> {
    return firstValueFrom(this.http.get<string[]>(SHIFT_NAMES_URL));
  }
}
