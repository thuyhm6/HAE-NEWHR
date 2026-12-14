import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export interface PersonOtRow {
  empId?: string;
  localName?: string;
  deptName?: string;
  itemName?: string;
  shiftName?: string;
  /** DD/MM/YYYY */
  arDateStr?: string;
  /** 0 = Chủ nhật */
  iweek?: string;
  /** HH:MI-HH:MI (giờ làm việc theo ca) */
  workTime?: string;
  /** Giờ quẹt thẻ vào/ra */
  indoorTime?: string;
  outdoorTime?: string;
  /** DD/MM/YYYY HH24:MI */
  otStartTime?: string;
  otEndTime?: string;
  /** QUANTITY (giờ) */
  workHour?: string;
}

export interface PersonOtFilter {
  startDate?: string;
  endDate?: string;
  minQuantity?: string;
  /** 'over' = AR_DETAIL_HAE_OT (viewPiciOtAffirmPBatchList) */
  source?: string;
}

const LIST_URL = '/ess/infoApply/api/personOt/list';

/** Tra cứu tăng ca cá nhân - port viewPersonOtApplyInfoList.jsp / viewPiciOtAffirmPBatchList.jsp (Hanwha_HAE). */
@Injectable({ providedIn: 'root' })
export class PersonOtApplyInfoListService {
  private readonly http = inject(HttpClient);

  getList(filter: PersonOtFilter): Promise<PersonOtRow[]> {
    const params: Record<string, string> = {};
    Object.entries(filter).forEach(([k, v]) => {
      if (v) params[k] = v;
    });
    return firstValueFrom(this.http.get<PersonOtRow[]>(LIST_URL, { params }));
  }
}
