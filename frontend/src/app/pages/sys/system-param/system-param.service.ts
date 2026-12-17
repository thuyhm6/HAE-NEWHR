import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

/**
 * API Tham số hệ thống (/sys/essParam/viewEssParamList) - xem SystemParamController (backend).
 * Giá trị lưu ở SY_SYSTEM_PARAM, được nạp vào cấu hình ứng dụng khi khởi động lại hệ thống.
 */
const LIST_URL = '/sys/essParam/api/systemParam/list';
const SAVE_URL = '/sys/essParam/api/systemParam/save';
const TEST_CARD_URL = '/sys/essParam/api/systemParam/testCard';
const TEST_URL_URL = '/sys/essParam/api/systemParam/testUrl';

export type ParamGroup = 'CLEVERSE' | 'APPROVAL' | 'MAIL' | 'CARD' | 'LOG';
export type ValueType = 'TEXT' | 'URL' | 'NUMBER' | 'BOOLEAN' | 'FLAG' | 'CRON' | 'PASSWORD';
/** DB = bảng tham số, ENV = biến môi trường, JVM = JVM option, FILE = application.properties, CODE = mặc định trong code */
export type RunningSource = 'DB' | 'ENV' | 'JVM' | 'FILE' | 'CODE';

export interface SystemParamRow {
  paramKey: string;
  paramGroup: ParamGroup;
  paramName?: string;
  /** null với tham số bí mật (xem hasValue) */
  paramValue?: string | null;
  valueType: ValueType;
  isSecret?: 'Y' | 'N';
  useYn?: 'Y' | 'N';
  description?: string;
  orderNo?: number;
  /** DD/MM/YYYY HH24:MI */
  updateDate?: string;
  updatedBy?: string;
  updatedByName?: string;
  hasValue?: boolean;
  runningValue?: string | null;
  runningSource?: RunningSource;
  fileValue?: string | null;
  pendingRestart?: boolean;
}

export interface SystemParamSaveItem {
  paramKey: string;
  paramValue: string | null;
  useYn: 'Y' | 'N';
  secretChanged: boolean;
}

export interface SystemParamResponse {
  success: boolean;
  messageKey?: string;
  message?: string;
  count?: number;
  errors?: string[];
}

export interface ConnectionTestBody {
  url?: string | null;
  username?: string | null;
  password?: string | null;
}

@Injectable({ providedIn: 'root' })
export class SystemParamService {
  private readonly http = inject(HttpClient);

  getList(paramGroup?: string | null): Promise<SystemParamRow[]> {
    let params = new HttpParams();
    if (paramGroup) params = params.set('paramGroup', paramGroup);
    return firstValueFrom(this.http.get<SystemParamRow[]>(LIST_URL, { params }));
  }

  save(items: SystemParamSaveItem[]): Promise<SystemParamResponse> {
    return firstValueFrom(this.http.post<SystemParamResponse>(SAVE_URL, { items }));
  }

  testCard(body: ConnectionTestBody): Promise<SystemParamResponse> {
    return firstValueFrom(this.http.post<SystemParamResponse>(TEST_CARD_URL, body));
  }

  testUrl(url: string): Promise<SystemParamResponse> {
    return firstValueFrom(this.http.post<SystemParamResponse>(TEST_URL_URL, { url }));
  }
}
