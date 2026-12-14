import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { SyLanguageName } from '../../../shared/sy-language-names/sy-language-names.service';

export interface SummaryItemRow {
  itemNo: string;
  staItemId?: string;
  itemName?: string;
  datatypeName?: string;
  activity?: number;
  names?: SyLanguageName[];
}

export interface SummaryItemSaveRequest {
  itemNo: string | null;
  staItemId: string;
  names: SyLanguageName[];
}

export interface SummaryItemResponse {
  success: boolean;
  messageKey?: string;
  message?: string;
}

const LIST_URL = '/ar/attendanceSettings/api/staItem/list';
const DETAIL_URL = '/ar/attendanceSettings/api/staItem/detail';
const SAVE_URL = '/ar/attendanceSettings/api/staItem/save';
const DELETE_URL = '/ar/attendanceSettings/api/staItem/delete';

/**
 * Hạng mục tổng hợp (AR_STA_ITEM) - port từ ar/attendanceSettings/viewSummaryItem.jsp (dự án cũ).
 * Backend: ArStaItemController.
 */
@Injectable({ providedIn: 'root' })
export class SummaryItemService {
  private readonly http = inject(HttpClient);

  getList(itemName?: string): Promise<SummaryItemRow[]> {
    const params: Record<string, string> = {};
    if (itemName) params['itemName'] = itemName;
    return firstValueFrom(this.http.get<SummaryItemRow[]>(LIST_URL, { params }));
  }

  getDetail(itemNo: string): Promise<SummaryItemRow> {
    return firstValueFrom(this.http.get<SummaryItemRow>(DETAIL_URL, { params: { itemNo } }));
  }

  save(payload: SummaryItemSaveRequest): Promise<SummaryItemResponse> {
    return firstValueFrom(this.http.post<SummaryItemResponse>(SAVE_URL, payload));
  }

  delete(itemNo: string): Promise<SummaryItemResponse> {
    return firstValueFrom(this.http.post<SummaryItemResponse>(DELETE_URL, null, { params: { itemNo } }));
  }
}
