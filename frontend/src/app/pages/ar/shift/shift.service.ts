import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { SyLanguageName } from '../../../shared/sy-language-names/sy-language-names.service';

export interface ShiftParamRow {
  pkNo: string;
  shiftId?: string;
  itemNo?: string;
  itemName?: string;
  /** -1 hôm qua, 0 hôm nay, 1 ngày tiếp theo */
  beginDayOffset?: number;
  /** HH:mm */
  fromTime?: string;
  endDayOffset?: number;
  toTime?: string;
  otTimeStart?: string;
}

export interface ShiftRow {
  shiftNo: string;
  shiftId?: string;
  shiftName?: string;
  datatype?: string;
  datatypeName?: string;
  deductTime?: number | null;
  /** HH:mm */
  otTimeStart?: string;
  /** HHMM-HHMM (có thể kèm hậu tố 休) */
  shiftShortName?: string;
  names?: SyLanguageName[];
  params?: ShiftParamRow[];
}

export interface ShiftParamItem {
  itemNo: string;
  fromTime: string;
  toTime: string;
  beginDayOffset: number;
  endDayOffset: number;
}

export interface ShiftSaveRequest {
  shiftNo: string | null;
  shiftId: string;
  datatype: string | null;
  deductTime: number | null;
  otTimeStart: string;
  workFrom: string;
  workTo: string;
  names: SyLanguageName[];
  params: ShiftParamItem[];
}

export interface ShiftResponse {
  success: boolean;
  messageKey?: string;
  message?: string;
}

/** Tính chất ca (SY_CODE) - <ait:SelectSyCodeByCpnyID parentNo="1439"/> bản cũ. */
export const SHIFT_DATATYPE_PARENT_CODE = '1439';
/** Hạng mục mặc định khi thêm dòng tham số ca (bản cũ chọn sẵn ITEM_NO = 15). */
export const SHIFT_DEFAULT_ITEM_NO = '15';

const LIST_URL = '/ar/attendanceSettings/api/shiftSetting/list';
const DETAIL_URL = '/ar/attendanceSettings/api/shiftSetting/detail';
const PARAMS_URL = '/ar/attendanceSettings/api/shiftSetting/params';
const SAVE_URL = '/ar/attendanceSettings/api/shiftSetting/save';
const DELETE_URL = '/ar/attendanceSettings/api/shiftSetting/delete';

/**
 * Ca làm việc (AR_SHIFT010/AR_SHIFT020) - port từ ar/attendanceSettings/viewShift.jsp.
 * Backend: ArShiftSettingController.
 */
@Injectable({ providedIn: 'root' })
export class ShiftService {
  private readonly http = inject(HttpClient);

  getList(): Promise<ShiftRow[]> {
    return firstValueFrom(this.http.get<ShiftRow[]>(LIST_URL));
  }

  getDetail(shiftNo: string): Promise<ShiftRow> {
    return firstValueFrom(this.http.get<ShiftRow>(DETAIL_URL, { params: { shiftNo } }));
  }

  getParams(shiftNo: string): Promise<ShiftParamRow[]> {
    return firstValueFrom(this.http.get<ShiftParamRow[]>(PARAMS_URL, { params: { shiftNo } }));
  }

  save(payload: ShiftSaveRequest): Promise<ShiftResponse> {
    return firstValueFrom(this.http.post<ShiftResponse>(SAVE_URL, payload));
  }

  delete(shiftNo: string): Promise<ShiftResponse> {
    return firstValueFrom(this.http.post<ShiftResponse>(DELETE_URL, null, { params: { shiftNo } }));
  }
}
