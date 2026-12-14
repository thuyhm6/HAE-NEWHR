import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export interface CycleParameterRow {
  paramNo: string;
  statNo?: string;
  statName?: string;
  cpnyId?: string;
  cpnyName?: string;
  /** dd/MM/yyyy */
  startDate?: string;
  /** dd/MM/yyyy */
  endDate?: string;
  activity?: number;
}

export interface CycleParameterSaveRequest {
  paramNo: string | null;
  statNo: string;
  /** dd/MM/yyyy */
  startDate: string;
  /** dd/MM/yyyy */
  endDate: string;
  activity: number;
}

export interface CycleParameterResponse {
  success: boolean;
  messageKey?: string;
  message?: string;
}

const LIST_URL = '/ar/attendanceSettings/api/cycleParameter/list';
const DETAIL_URL = '/ar/attendanceSettings/api/cycleParameter/detail';
const COMPANY_URL = '/ar/attendanceSettings/api/cycleParameter/currentCompany';
const SAVE_URL = '/ar/attendanceSettings/api/cycleParameter/save';
const DELETE_URL = '/ar/attendanceSettings/api/cycleParameter/delete';

/**
 * Tham số khoảng thời gian theo công ty (AR_STATISTIC_DATE_PARAM) - port từ
 * ar/attendanceSettings/viewCycleParameter.jsp. Backend: ArStatisticDateParamController.
 */
@Injectable({ providedIn: 'root' })
export class CycleParameterService {
  private readonly http = inject(HttpClient);

  getList(aliasName?: string): Promise<CycleParameterRow[]> {
    const params: Record<string, string> = {};
    if (aliasName) params['aliasName'] = aliasName;
    return firstValueFrom(this.http.get<CycleParameterRow[]>(LIST_URL, { params }));
  }

  getDetail(paramNo: string): Promise<CycleParameterRow> {
    return firstValueFrom(this.http.get<CycleParameterRow>(DETAIL_URL, { params: { paramNo } }));
  }

  getCurrentCompany(): Promise<{ cpnyName?: string }> {
    return firstValueFrom(this.http.get<{ cpnyName?: string }>(COMPANY_URL));
  }

  save(payload: CycleParameterSaveRequest): Promise<CycleParameterResponse> {
    return firstValueFrom(this.http.post<CycleParameterResponse>(SAVE_URL, payload));
  }

  delete(paramNo: string): Promise<CycleParameterResponse> {
    return firstValueFrom(this.http.post<CycleParameterResponse>(DELETE_URL, null, { params: { paramNo } }));
  }
}
