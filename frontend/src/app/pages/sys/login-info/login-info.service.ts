import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

/**
 * API Quản lý thông tin đăng nhập (/sys/rightsManagement/viewLoginInfo) - xem LoginInfoController (backend),
 * port từ LoginInfoCtroller dự án cũ + nhật ký thao tác theo phiên (mới).
 */
const LIST_URL = '/sys/rightsManagement/api/loginInfo/list';
const ACTIONS_URL = '/sys/rightsManagement/api/loginInfo/actions';

export type SessionStatus = 'ONLINE' | 'ENDED' | 'EXPIRED' | 'LEGACY';
export type ActionType = 'OPEN' | 'VIEW' | 'SAVE' | 'DELETE' | 'IMPORT' | 'EXPORT' | 'OTHER';

export interface LoginInfoRow {
  loginNo: number;
  personId?: string;
  empId?: string;
  empName?: string;
  deptName?: string;
  cpnyName?: string;
  ip?: string;
  /** DD/MM/YYYY HH24:MI:SS */
  loginDate?: string;
  lastAccessDate?: string;
  logoutDate?: string;
  /** LOGOUT | LOCK | TIMEOUT */
  logoutType?: string;
  sessionStatus?: SessionStatus;
  durationMinutes?: number;
  actionCount?: number;
  userAgent?: string;
}

export interface LoginInfoFilter {
  empKey?: string;
  /** DD/MM/YYYY */
  fromDate?: string;
  toDate?: string;
  ip?: string;
  status?: string;
}

export interface UserActionRow {
  logNo: number;
  /** DD/MM/YYYY HH24:MI:SS */
  actionDate?: string;
  pageUrl?: string;
  pageName?: string;
  requestUri?: string;
  httpMethod?: string;
  actionType?: ActionType;
  queryString?: string;
  statusCode?: number;
  durationMs?: number;
  ip?: string;
  errorMsg?: string;
  personId?: string;
  actEmpId?: string;
  actEmpName?: string;
}

export interface LoginActionsResponse {
  session: LoginInfoRow;
  actions: UserActionRow[];
}

@Injectable({ providedIn: 'root' })
export class LoginInfoService {
  private readonly http = inject(HttpClient);

  getList(filter: LoginInfoFilter): Promise<LoginInfoRow[]> {
    let params = new HttpParams();
    for (const [k, v] of Object.entries(filter)) {
      if (v != null && v !== '') params = params.set(k, String(v));
    }
    return firstValueFrom(this.http.get<LoginInfoRow[]>(LIST_URL, { params }));
  }

  getActions(loginNo: number): Promise<LoginActionsResponse> {
    return firstValueFrom(
      this.http.get<LoginActionsResponse>(ACTIONS_URL, { params: new HttpParams().set('loginNo', String(loginNo)) }),
    );
  }
}
