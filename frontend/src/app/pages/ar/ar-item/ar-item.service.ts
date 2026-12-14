import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { SyLanguageName } from '../../../shared/sy-language-names/sy-language-names.service';

export interface ArItemRow {
  itemNo: string;
  itemId?: string;
  itemName?: string;
  shortName?: string;
  itemGroupCode?: string;
  itemGroup?: string;
  hrPolicy?: string;
  description?: string;
  activity?: number;
  names?: SyLanguageName[];
}

export interface ArItemSaveRequest {
  itemNo: string | null;
  itemId: string;
  shortName: string;
  itemGroupCode: string | null;
  activity: number;
  hrPolicy: string;
  description: string;
  names: SyLanguageName[];
}

export interface ArItemResponse {
  success: boolean;
  messageKey?: string;
  message?: string;
}

/** Nhóm hạng mục chấm công (SY_CODE) - <ait:SelectSyCodeByCpnyID parentNo="1429"/> bản cũ. */
export const AR_ITEM_GROUP_PARENT_CODE = '1429';

export const AR_ITEM_LIST_URL = '/ar/attendanceSettings/api/arItem/list';
const DETAIL_URL = '/ar/attendanceSettings/api/arItem/detail';
const SAVE_URL = '/ar/attendanceSettings/api/arItem/save';
const DELETE_URL = '/ar/attendanceSettings/api/arItem/delete';

/**
 * Hạng mục chấm công (AR_ITEM) - port từ ar/attendanceSettings/viewItem.jsp.
 * Backend: ArItemController.
 */
@Injectable({ providedIn: 'root' })
export class ArItemService {
  private readonly http = inject(HttpClient);

  getList(itemName?: string): Promise<ArItemRow[]> {
    const params: Record<string, string> = {};
    if (itemName) params['itemName'] = itemName;
    return firstValueFrom(this.http.get<ArItemRow[]>(AR_ITEM_LIST_URL, { params }));
  }

  getDetail(itemNo: string): Promise<ArItemRow> {
    return firstValueFrom(this.http.get<ArItemRow>(DETAIL_URL, { params: { itemNo } }));
  }

  save(payload: ArItemSaveRequest): Promise<ArItemResponse> {
    return firstValueFrom(this.http.post<ArItemResponse>(SAVE_URL, payload));
  }

  delete(itemNo: string): Promise<ArItemResponse> {
    return firstValueFrom(this.http.post<ArItemResponse>(DELETE_URL, null, { params: { itemNo } }));
  }
}
