import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { SyLanguageName } from '../../../shared/sy-language-names/sy-language-names.service';

export interface CycleRow {
  statNo: string;
  statName?: string;
  startDay?: number;
  endDay?: number;
  activity?: number;
  names?: SyLanguageName[];
}

export interface CycleSaveRequest {
  statNo: string | null;
  startDay: number | null;
  endDay: number | null;
  activity: number;
  names: SyLanguageName[];
}

export interface CycleResponse {
  success: boolean;
  messageKey?: string;
  message?: string;
}

const LIST_URL = '/ar/attendanceSettings/api/cycle/list';
const DETAIL_URL = '/ar/attendanceSettings/api/cycle/detail';
const SAVE_URL = '/ar/attendanceSettings/api/cycle/save';
const DELETE_URL = '/ar/attendanceSettings/api/cycle/delete';

/**
 * Khoảng thời gian chấm công (AR_STATISTIC_DATE) - port từ
 * ar/attendanceSettings/viewCycle.jsp dự án cũ. Backend: ArStatisticDateController.
 */
@Injectable({ providedIn: 'root' })
export class CycleService {
  private readonly http = inject(HttpClient);

  getList(statName?: string): Promise<CycleRow[]> {
    const params: Record<string, string> = {};
    if (statName) params['statName'] = statName;
    return firstValueFrom(this.http.get<CycleRow[]>(LIST_URL, { params }));
  }

  getDetail(statNo: string): Promise<CycleRow> {
    return firstValueFrom(this.http.get<CycleRow>(DETAIL_URL, { params: { statNo } }));
  }

  save(payload: CycleSaveRequest): Promise<CycleResponse> {
    return firstValueFrom(this.http.post<CycleResponse>(SAVE_URL, payload));
  }

  delete(statNo: string): Promise<CycleResponse> {
    return firstValueFrom(this.http.post<CycleResponse>(DELETE_URL, null, { params: { statNo } }));
  }
}
