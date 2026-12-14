import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export interface AttendanceSearchRow {
  arDateStr?: string;
  empId?: string;
  localName?: string;
  deptName?: string;
  postGradeName?: string;
  postFamilyName?: string;
  shiftName?: string;
  itemName?: string;
  fromTime?: string;
  toTime?: string;
  quantity?: string;
  unit?: string;
  statusName?: string;
  remark?: string;
  updatedBy?: string;
  updateDate?: string;
  /** 1 = Chủ nhật ... 7 = Thứ bảy */
  iWeek?: string;
  shiftGroupName?: string;
  shiftStartTime?: string;
  shiftEndTime?: string;
  indoorTime?: string;
  outdoorTime?: string;
}

export interface AttendanceSearchFilter {
  keyword?: string;
  deptNos?: string;
  fromDate?: string;
  toDate?: string;
  postFamily?: string;
  shiftNo?: string;
  itemNo?: string;
  /** Nhiều loại chấm công: a,b,c */
  itemNos?: string;
  /** Thời gian tăng ca tối thiểu (>=) */
  otLength?: string;
}

export interface ItemOption {
  itemNo?: string;
  itemName?: string;
}

export interface SyncCleverseTestPayload {
  enterCd: string;
  sabun: string;
  gntCd: string;
  sYmd: string;
  eYmd: string;
  orgCd: string;
  instanceId: string;
  cancelYn: string;
  ifId: string;
  status: string;
  reason: string;
}

export interface SyncCleverseTestResponse {
  success: boolean;
  result?: string;
  message?: string;
  messageKey?: string;
}

/** Cấu hình API test Cleverse (backend cleverse.test-api.enabled / cleverse.attendance.endpoint). */
export interface SyncCleverseConfig {
  enabled: boolean;
  endpoint: string;
}

const LIST_URL = '/ar/attendanceMintenance/api/attendanceSearch/list';
const ITEM_OPTIONS_URL = '/ar/attendanceSettings/api/arItemParam/options';
const SYNC_TEST_URL = '/ar/attendanceMintenance/api/syncCleverse/test';
const SYNC_CONFIG_URL = '/ar/attendanceMintenance/api/syncCleverse/config';

/**
 * Tra cứu chi tiết công (nghỉ phép/chấm công bất thường) theo phòng ban được
 * phân quyền - port lại từ
 * ar/attendanceMintenance/viewAttendanceManagentForSerchInfoList.html (đã
 * xoá). Backend trả mảng phẳng (không phân trang server-side, dùng chung
 * bảng AR_DETAIL_HAE với trang tra cứu OT ở `attendance-ot-search`, chỉ khác
 * điều kiện lọc ITEM_NO). Có thêm modal test gửi dữ liệu chấm công lên
 * Cleverse - chỉ để test nội bộ, chỉ hiện khi backend bật cleverse.test-api.enabled.
 */
@Injectable({ providedIn: 'root' })
export class AttendanceSearchService {
  private readonly http = inject(HttpClient);

  getList(filter: AttendanceSearchFilter): Promise<AttendanceSearchRow[]> {
    return firstValueFrom(this.http.get<AttendanceSearchRow[]>(LIST_URL, { params: this.toHttpParams(filter) }));
  }

  getItemOptions(type: 'attendance' | 'overtime'): Promise<ItemOption[]> {
    return firstValueFrom(this.http.get<ItemOption[]>(ITEM_OPTIONS_URL, { params: { type } }));
  }

  getSyncCleverseConfig(): Promise<SyncCleverseConfig> {
    return firstValueFrom(this.http.get<SyncCleverseConfig>(SYNC_CONFIG_URL));
  }

  syncCleverseTest(payload: SyncCleverseTestPayload): Promise<SyncCleverseTestResponse> {
    return firstValueFrom(this.http.post<SyncCleverseTestResponse>(SYNC_TEST_URL, payload));
  }

  private toHttpParams(filter: object): Record<string, string> {
    const params: Record<string, string> = {};
    Object.entries(filter).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        params[key] = String(value);
      }
    });
    return params;
  }
}

/** Key i18n thứ trong tuần theo TO_CHAR(...,'D') của Oracle (1 = Chủ nhật) - giống JSP cũ. */
const WEEK_KEYS: Record<string, [string, string]> = {
  '1': ['ar.week.XINGQIRI.b', 'Chủ nhật'],
  '2': ['ar.week.XINGQIYI.b', 'Thứ hai'],
  '3': ['ar.week.XINGQIER.b', 'Thứ ba'],
  '4': ['ar.week.XINGQISAN.b', 'Thứ tư'],
  '5': ['ar.week.XINGQISI.b', 'Thứ năm'],
  '6': ['ar.week.XINGQIWU.b', 'Thứ sáu'],
  '7': ['ar.week.XINGQILIU.b', 'Thứ bảy'],
};

/** Key i18n đơn vị thời lượng (DAY/HOUR/MINUTE/TIME) - giống JSP cũ. */
const UNIT_KEYS: Record<string, [string, string]> = {
  DAY: ['ar.viewsummaryparameteritem.title.day', 'Ngày'],
  HOUR: ['ar.viewsummaryparameteritem.title.hour', 'Giờ'],
  MINUTE: ['ar.viewsummaryparameteritem.title.minite', 'Phút'],
  TIME: ['ar.viewitemparameter.title.timeofunit', 'Lần'],
};

type Translate = (key: string, fallback: string) => string;

export function weekLabel(t: Translate, iWeek?: string): string {
  const k = iWeek ? WEEK_KEYS[iWeek] : undefined;
  return k ? t(k[0], k[1]) : '';
}

export function durationLabel(t: Translate, quantity?: string, unit?: string): string {
  const k = unit ? UNIT_KEYS[unit] : undefined;
  return k ? `${quantity ?? ''} ${t(k[0], k[1])}` : '';
}
