import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { toHttpParams } from '../leave-confirm/leave-confirm.service';

export interface UseOfAnnualLeaveRow {
  personId?: string;
  empId?: string;
  localName?: string;
  deptNo?: string;
  deptName?: string;
  /** DD/MM/YYYY */
  dateStarted?: string;
  totVacCnt?: number | null;
  addVac?: number | null;
  lastYearVac?: number | null;
  useVacCnt?: number | null;
  useVac?: number | null;
  affirmUseVac?: number | null;
  remark?: string;
}

export interface UseOfAnnualLeaveFilter {
  keyword?: string;
  /** Mã phòng ban nối bằng dấu phẩy */
  deptNos?: string;
  empOffice?: string;
  empTypeCode?: string;
  /** YYYY */
  varYear?: string;
}

const LIST_URL = '/ess/viewDept/api/useOfAnnualLeave/list';

/** Mã cha SY_CODE dùng cho bộ lọc - giống JSP cũ. */
export const EMP_OFFICE_PARENT_CODE = '15118';
export const EMP_TYPE_PARENT_CODE = '13864';

/**
 * Tình hình sử dụng phép năm (nội vụ và trưởng bộ phận) - port từ ess/viewDept/viewUseOfAnnualLeaveList.jsp.
 * Xem EssUseOfAnnualLeaveController#getList. Trả toàn bộ danh sách (bản cũ phân trang phía client).
 */
@Injectable({ providedIn: 'root' })
export class UseOfAnnualLeaveListService {
  private readonly http = inject(HttpClient);

  getList(filter: UseOfAnnualLeaveFilter): Promise<UseOfAnnualLeaveRow[]> {
    return firstValueFrom(this.http.get<UseOfAnnualLeaveRow[]>(LIST_URL, { params: toHttpParams({ ...filter }) }));
  }
}
