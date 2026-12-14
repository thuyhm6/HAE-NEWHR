import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export interface ArItemParamRow {
  arParamNo: string;
  itemNo?: string;
  itemId?: string;
  itemName?: string;
  /** 'constant' = nhóm mặc định */
  groupNo?: string;
  groupName?: string;
  cpnyId?: string;
  cpnyName?: string;
  /** MINUTE / HOUR / DAY / TIME */
  unit?: string;
  unitValue?: number | null;
  minValue?: number | null;
  maxValue?: number | null;
  cardFlag?: number;
  cardFromFlag?: number;
  cardFromOffset?: number | null;
  cardFromRelation?: string;
  cardToFlag?: number;
  cardToOffset?: number | null;
  cardToRelation?: string;
  applyFlag?: number;
  applyType?: string;
  applyFulldayValue?: number | null;
  applyCardPriority?: number;
  /** "1440,1441,..." */
  dateType?: string;
  detailContent?: string;
  activity?: number;
}

export interface ArItemParamSaveRequest {
  arParamNo: string | null;
  itemNo: string;
  unit: string;
  unitValue: number | null;
  minValue: number | null;
  maxValue: number | null;
  cardFlag: number;
  cardFromFlag: number;
  cardFromOffset: number | null;
  cardFromRelation: string;
  cardToFlag: number;
  cardToOffset: number | null;
  cardToRelation: string;
  applyFlag: number;
  applyType: string | null;
  applyFulldayValue: number | null;
  applyCardPriority: number;
  dateType: string;
  detailContent: string;
  activity: number;
}

export interface ApplyTypeOption {
  codeNo: string;
  codeName?: string;
}

export interface ArItemParamResponse {
  success: boolean;
  messageKey?: string;
  message?: string;
}

/** Loại ngày hiệu lực (checkbox DATE_TYPE bản cũ). */
export const ITEM_PARAM_DATE_TYPES: { value: string; key: string; fallback: string }[] = [
  { value: '1440', key: 'ar.viewitemparameter.title.pingshi', fallback: 'Ngày thường' },
  { value: '90000425', key: 'ar.viewComanyCalendar.DAIXINJIA.b', fallback: 'Nghỉ hưởng lương' },
  { value: '1441', key: 'ar.viewitemparameter.title.zhoumo', fallback: 'Cuối tuần' },
  { value: '1442', key: 'ar.viewitemparameter.title.jiejiari', fallback: 'Ngày nghỉ lễ' },
];

/** Đơn vị (UNIT bản cũ). */
export const ITEM_PARAM_UNITS: { value: string; key: string; fallback: string }[] = [
  { value: 'MINUTE', key: 'ar.viewitemparameter.title.fenzhong', fallback: 'Phút' },
  { value: 'HOUR', key: 'ar.viewitemparameter.title.xiaoshi', fallback: 'Tiếng' },
  { value: 'DAY', key: 'ar.viewitemparameter.title.dayofunit', fallback: 'Ngày' },
  { value: 'TIME', key: 'ar.viewitemparameter.title.timeofunit', fallback: 'Lần' },
];

const LIST_URL = '/ar/attendanceSettings/api/arItemParam/list';
const LIST_BY_ITEM_URL = '/ar/attendanceSettings/api/arItemParam/listByItem';
const DETAIL_URL = '/ar/attendanceSettings/api/arItemParam/detail';
const APPLY_TYPES_URL = '/ar/attendanceSettings/api/arItemParam/applyTypes';
const SAVE_URL = '/ar/attendanceSettings/api/arItemParam/save';
const DELETE_URL = '/ar/attendanceSettings/api/arItemParam/delete';

/**
 * Tham số hạng mục chấm công (AR_ITEM_PARAM) - dùng cho viewItemParamList và
 * viewItemParameter. Backend: ArItemParamController.
 */
@Injectable({ providedIn: 'root' })
export class ArItemParamListService {
  private readonly http = inject(HttpClient);

  getList(itemName?: string): Promise<ArItemParamRow[]> {
    const params: Record<string, string> = {};
    if (itemName) params['itemName'] = itemName;
    return firstValueFrom(this.http.get<ArItemParamRow[]>(LIST_URL, { params }));
  }

  getListByItem(itemNo: string): Promise<ArItemParamRow[]> {
    return firstValueFrom(this.http.get<ArItemParamRow[]>(LIST_BY_ITEM_URL, { params: { itemNo } }));
  }

  getDetail(arParamNo: string): Promise<ArItemParamRow> {
    return firstValueFrom(this.http.get<ArItemParamRow>(DETAIL_URL, { params: { arParamNo } }));
  }

  getApplyTypes(): Promise<ApplyTypeOption[]> {
    return firstValueFrom(this.http.get<ApplyTypeOption[]>(APPLY_TYPES_URL));
  }

  save(payload: ArItemParamSaveRequest): Promise<ArItemParamResponse> {
    return firstValueFrom(this.http.post<ArItemParamResponse>(SAVE_URL, payload));
  }

  delete(arParamNo: string): Promise<ArItemParamResponse> {
    return firstValueFrom(this.http.post<ArItemParamResponse>(DELETE_URL, null, { params: { arParamNo } }));
  }
}
