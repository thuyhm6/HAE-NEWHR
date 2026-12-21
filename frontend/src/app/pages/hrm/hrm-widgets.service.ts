import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export interface EmpMonthlyStatsDto {
  monthNum: number;
  empCount: number;
  newJoinerCount: number;
  leaverCount: number;
}

export type EmpStatType = 'TOTAL' | 'INCUMBENCY' | 'QUIT' | 'NEW';
export type EmpStatFlag = 'lastYear' | 'lastMonth' | 'currMonth';

export interface HrmHomeEmpStat {
  type: EmpStatType;
  lastYear: number;
  lastMonth: number;
  currMonth: number;
}

/** Xem HrmHomeSummaryDto (backend). Các count cảnh báo = null khi user không có quyền xem. */
export interface HrmHomeSummary {
  superUser: boolean;
  superHrUser: boolean;
  hrUser: boolean;
  orgUser: boolean;
  arUser: boolean;
  wageUser: boolean;
  baoXianUser: boolean;
  recruitUser: boolean;
  evsUser: boolean;
  traUser: boolean;
  informationUser: boolean;
  gaViewUser: boolean;
  empStats: HrmHomeEmpStat[];
  notExistsContractCnt: number | null;
  expiringContractCnt: number | null;
  photoMissingCnt: number | null;
  becomeRegularCnt: number | null;
  familyCnt: number | null;
}

export interface HrmHomePerson {
  empId: string;
  localName: string;
  deptName: string;
  postGrade: string;
  mainBusiness: string;
  empType: string;
  empOffice: string;
  dateStarted: string;
  dateLeft: string;
}

export interface HrmHomeLabelValue {
  code: string | null;
  label: string | null;
  value: number;
  /** Chỉ có ở deptHeadcount: cấp phòng ban DEPT_LEVEL 1, 2, 3. */
  deptLevel?: number | null;
}

export interface HrmHomeKpi {
  headcount: number;
  headcountMonthStart: number;
  headcountYearStart: number;
  newThisMonth: number;
  quitThisMonth: number;
  quitYtd: number;
  onLeaveToday: number;
  otHoursThisMonth: number;
  otHoursLastMonth: number;
}

/** Xem HrmHomeAnalyticsDto (backend). */
export interface HrmHomeAnalytics {
  kpi: HrmHomeKpi;
  deptHeadcount: HrmHomeLabelValue[];
  gender: HrmHomeLabelValue[];
  ageGroups: HrmHomeLabelValue[];
  seniorityGroups: HrmHomeLabelValue[];
  empTypes: HrmHomeLabelValue[];
  otMonthly: HrmHomeLabelValue[];
}

const SUMMARY_URL = '/hrm/home/api/summary';
const ANALYTICS_URL = '/hrm/home/api/analytics';
const PERSON_LIST_URL = '/hrm/home/api/personList';

/**
 * API cho dashboard HRM: thống kê theo tháng (biểu đồ) + dữ liệu trang chủ port từ
 * login/home.jsp + main_hub.jsp dự án cũ (xem HrmHomeController).
 */
@Injectable({ providedIn: 'root' })
export class HrmWidgetsService {
  private readonly http = inject(HttpClient);

  getEmpMonthlyStats(year: number): Promise<EmpMonthlyStatsDto[]> {
    return firstValueFrom(
      this.http.get<EmpMonthlyStatsDto[]>('/hrm/api/empMonthlyStats', { params: { year } }),
    );
  }

  getSummary(): Promise<HrmHomeSummary> {
    return firstValueFrom(this.http.get<HrmHomeSummary>(SUMMARY_URL));
  }

  getAnalytics(): Promise<HrmHomeAnalytics> {
    return firstValueFrom(this.http.get<HrmHomeAnalytics>(ANALYTICS_URL));
  }

  getPersonList(type: EmpStatType, flag: EmpStatFlag): Promise<HrmHomePerson[]> {
    return firstValueFrom(this.http.get<HrmHomePerson[]>(PERSON_LIST_URL, { params: { type, flag } }));
  }
}
