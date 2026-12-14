import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { SummaryItemRow } from '../summary-item/summary-item.service';

export interface SummaryParamItemRow {
  paramNo: string;
  itemNo: string;
  staItemId?: string;
  itemName?: string;
  cpnyId?: string;
  cpnyName?: string;
  unit?: string;
  minUnit?: string;
  activity?: number;
  calOrder?: number;
}

export interface SummaryParamItemSaveRequest {
  paramNo: string | null;
  itemNo: string;
  unit: string;
  minUnit: string;
  activity: number;
}

export interface SummaryParamItemResponse {
  success: boolean;
  messageKey?: string;
  message?: string;
}

/** Đơn vị (UNIT) bản cũ. */
export const SUMMARY_PARAM_UNITS: { value: string; key: string; fallback: string }[] = [
  { value: 'DAY', key: 'ar.viewsummaryparameteritem.title.day', fallback: 'Ngày' },
  { value: 'HOUR', key: 'ar.viewsummaryparameteritem.title.hour', fallback: 'Tiếng' },
  { value: 'MINUTE', key: 'ar.viewsummaryparameteritem.title.minite', fallback: 'Phút' },
  { value: 'TIME', key: 'ar.viewsummaryparameteritem.title.count', fallback: 'Số lượng' },
];

/** Giá trị nhỏ nhất (MIN_UNIT) bản cũ. */
export const SUMMARY_PARAM_MIN_UNITS = ['0.5', '1', '0.25', '0.05', '0.01'];

const LIST_URL = '/ar/attendanceSettings/api/staItemParam/list';
const DETAIL_URL = '/ar/attendanceSettings/api/staItemParam/detail';
const AVAILABLE_URL = '/ar/attendanceSettings/api/staItemParam/availableItems';
const SAVE_URL = '/ar/attendanceSettings/api/staItemParam/save';
const DELETE_URL = '/ar/attendanceSettings/api/staItemParam/delete';
const SWAP_URL = '/ar/attendanceSettings/api/staItemParam/swapOrder';

/**
 * Thông số hạng mục tổng hợp (AR_STA_ITEM_PARAM) - port từ ar/attendanceSettings/viewSummaryParamItem.jsp (dự án cũ).
 * Backend: ArStaItemParamController.
 */
@Injectable({ providedIn: 'root' })
export class SummaryParamItemService {
  private readonly http = inject(HttpClient);

  getList(itemName?: string): Promise<SummaryParamItemRow[]> {
    const params: Record<string, string> = {};
    if (itemName) params['itemName'] = itemName;
    return firstValueFrom(this.http.get<SummaryParamItemRow[]>(LIST_URL, { params }));
  }

  getDetail(paramNo: string): Promise<SummaryParamItemRow> {
    return firstValueFrom(this.http.get<SummaryParamItemRow>(DETAIL_URL, { params: { paramNo } }));
  }

  getAvailableItems(): Promise<SummaryItemRow[]> {
    return firstValueFrom(this.http.get<SummaryItemRow[]>(AVAILABLE_URL));
  }

  save(payload: SummaryParamItemSaveRequest): Promise<SummaryParamItemResponse> {
    return firstValueFrom(this.http.post<SummaryParamItemResponse>(SAVE_URL, payload));
  }

  delete(paramNo: string): Promise<SummaryParamItemResponse> {
    return firstValueFrom(this.http.post<SummaryParamItemResponse>(DELETE_URL, null, { params: { paramNo } }));
  }

  swapOrder(paramNo: string, otherParamNo: string): Promise<SummaryParamItemResponse> {
    return firstValueFrom(
      this.http.post<SummaryParamItemResponse>(SWAP_URL, null, { params: { paramNo, otherParamNo } }),
    );
  }
}
