import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { toHttpParams } from '../leave-confirm/leave-confirm.service';

export interface CoordApplyAttendanceRow {
  empId?: string;
  localName?: string;
  deptName?: string;
  postGradeName?: string;
  shiftName?: string;
  shiftTime?: string;
  itemName?: string;
  quantity?: string | number;
  unit?: string;
  arDateStr?: string;
  fromDate?: string;
  toTime?: string;
  nightWorkHours?: string;
}

/** Ngày dạng yyyy/MM/dd; nhiều giá trị nối bằng dấu phẩy. */
export interface CoordApplyAttendanceFilter {
  keyword?: string;
  deptNos?: string;
  startDate?: string;
  endDate?: string;
  shiftNo?: string;
  itemNos?: string;
  postFamilies?: string;
  empTypeCode?: string;
  empOffice?: string;
}

const LIST_URL = '/ess/infoApplyAttendance/api/coordApply/list';

/** Mã cha SY_CODE dùng cho bộ lọc (giống JSP cũ). */
export const EMP_TYPE_PARENT_CODE = '13864';
export const EMP_OFFICE_PARENT_CODE = '15118';

/**
 * Port từ ess/infoApplyAttendance/viewCoordApplyAttendanceInfoList.jsp - xem
 * EssInfoApplyAttendanceController#getCoordApplyAttendanceList. Trả toàn bộ danh sách
 * (bản cũ phân trang phía client bằng DataTables).
 */
@Injectable({ providedIn: 'root' })
export class CoordApplyAttendanceListService {
  private readonly http = inject(HttpClient);

  getList(filter: CoordApplyAttendanceFilter): Promise<CoordApplyAttendanceRow[]> {
    return firstValueFrom(
      this.http.get<CoordApplyAttendanceRow[]>(LIST_URL, { params: toHttpParams({ ...filter }) }),
    );
  }
}
