import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

/** JOIN = vào làm, LEAVE = nghỉ việc, HEAD = nhân sự đang làm việc (đầu năm / cuối tháng). */
export type MonthCountType = 'JOIN' | 'LEAVE' | 'HEAD';

export interface MonthCountFilter {
  /** Năm yyyy */
  year: string;
  /** Mã phòng ban, phân tách dấu phẩy */
  deptNos?: string;
  /** Loại nhân viên (SY_CODE 13864), phân tách dấu phẩy */
  empTypeCodes?: string;
}

export interface MonthCountEmpQuery extends MonthCountFilter {
  type: MonthCountType;
  /** JOIN/LEAVE: 1..12 hoặc bỏ trống = cả năm; HEAD: 0 = đầu năm, 1..12 = cuối tháng */
  month?: number;
  /** Lọc đúng 1 phòng ban (ô trong bảng phòng ban × tháng) */
  deptNo?: string;
}

export interface MonthCountMonthRow {
  month: number;
  joinCount: number;
  leaveCount: number;
  /** null nếu tháng chưa tới */
  headcount: number | null;
}

export interface MonthCountDeptRow {
  deptNo: string;
  deptName: string;
  /** index 0 = tháng 1 */
  joinCounts: number[];
  leaveCounts: number[];
  totalJoin: number;
  totalLeave: number;
}

export interface MonthCountSummary {
  year: string;
  openingHeadcount: number;
  totalJoin: number;
  totalLeave: number;
  months: MonthCountMonthRow[];
  depts: MonthCountDeptRow[];
}

export interface MonthCountEmpRow {
  empId?: string;
  localName?: string;
  deptName?: string;
  postFamilyName?: string;
  postGradeName?: string;
  empTypeName?: string;
  sexName?: string;
  dateStarted?: string;
  dateLeft?: string;
  empOfficeName?: string;
}

export interface SyCodeOption {
  codeNo: string;
  codeName?: string;
  nameVi?: string;
}

export interface AuthorizedDeptNode {
  id: string;
  text: string;
  parent: string;
}

/** Bộ URL API theo phạm vi dữ liệu (ESS: phòng ban phụ trách / HR: toàn công ty). */
export interface MonthCountApiUrls {
  summary: string;
  empList: string;
  /** Cây phòng ban dạng phẳng id/text/parent */
  departments: string;
}

/** ESS /ess/viewDept/monthCountInfoList - phòng ban người đăng nhập phụ trách. */
export const MONTH_COUNT_DEPT_URLS: MonthCountApiUrls = {
  summary: '/ess/viewDept/api/monthCountInfo/summary',
  empList: '/ess/viewDept/api/monthCountInfo/empList',
  // Dùng lại API cây phòng ban được phân quyền giống ManageCountInfoListService.
  departments: '/ar/attendanceSettings/api/arSupervisor/authorized-departments',
};

/** HR /hrm/approve/hrCountInfoList - toàn công ty (xem HrCountInfoController). */
export const MONTH_COUNT_COMPANY_URLS: MonthCountApiUrls = {
  summary: '/hrm/approve/api/hrCountInfo/summary',
  empList: '/hrm/approve/api/hrCountInfo/empList',
  departments: '/hrm/approve/api/hrCountInfo/departments',
};

// Dùng lại API danh mục mã giống ManageCountInfoListService.
const CODE_LIST_URL = '/sys/api/getCode/list';

/**
 * Thống kê vào làm / nghỉ việc theo tháng - xem EssViewDeptController#viewMonthCountInfoList()
 * và HrCountInfoController#viewHrCountInfoList() (cùng service, khác bộ URL).
 */
@Injectable({ providedIn: 'root' })
export class MonthCountInfoListService {
  private readonly http = inject(HttpClient);

  getSummary(filter: MonthCountFilter, urls: MonthCountApiUrls = MONTH_COUNT_DEPT_URLS): Promise<MonthCountSummary> {
    return firstValueFrom(this.http.get<MonthCountSummary>(urls.summary, { params: toParams({ ...filter }) }));
  }

  getEmpList(query: MonthCountEmpQuery, urls: MonthCountApiUrls = MONTH_COUNT_DEPT_URLS): Promise<MonthCountEmpRow[]> {
    return firstValueFrom(this.http.get<MonthCountEmpRow[]>(urls.empList, { params: toParams({ ...query }) }));
  }

  getCodeList(parentCodeNo: string): Promise<SyCodeOption[]> {
    return firstValueFrom(this.http.get<SyCodeOption[]>(CODE_LIST_URL, { params: { parentCodeNo } }));
  }

  getDepartments(urls: MonthCountApiUrls = MONTH_COUNT_DEPT_URLS): Promise<AuthorizedDeptNode[]> {
    return firstValueFrom(this.http.get<AuthorizedDeptNode[]>(urls.departments));
  }
}

function toParams(obj: Record<string, string | number | undefined | null>): Record<string, string> {
  const params: Record<string, string> = {};
  Object.keys(obj).forEach((key) => {
    const value = obj[key];
    if (value !== undefined && value !== null && value !== '') {
      params[key] = String(value);
    }
  });
  return params;
}
