import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export interface DeptManageRow {
  manageNo: string;
  deptNo: string;
  deptName?: string;
  parentDeptNo?: string;
  lockDate?: string;
  lockAttenFlag?: number;
  lockAttenExFlag?: number;
  lockOtFlag?: number;
  updatedBy?: string;
  updateDate?: string;
  treeLevel?: number;
}

export interface DeptManageSaveItem {
  manageNo: string;
  lockAttenFlag: number;
  lockAttenExFlag: number;
  lockOtFlag: number;
}

export interface DeptManageUnifyRequest {
  deptNo: string;
  startDate: string;
  endDate: string;
  flag: 0 | 1;
  sonFlag: boolean;
}

export interface DeptManageResponse {
  success: boolean;
  messageKey?: string;
  message?: string;
}

const LIST_URL = '/ar/attendanceSettings/api/departmentManage/list';
const SAVE_URL = '/ar/attendanceSettings/api/departmentManage/save';
const UNIFY_URL = '/ar/attendanceSettings/api/departmentManage/unify';

/** Khóa chấm công theo phòng ban - xem ArDepartmentManageController. */
@Injectable({ providedIn: 'root' })
export class DepartManagerListService {
  private readonly http = inject(HttpClient);

  getList(lockDate: string, deptNo: string | null, sonFlag: boolean): Promise<DeptManageRow[]> {
    const params: Record<string, string> = { lockDate, sonFlag: String(sonFlag) };
    if (deptNo) params['deptNo'] = deptNo;
    return firstValueFrom(this.http.get<DeptManageRow[]>(LIST_URL, { params }));
  }

  save(items: DeptManageSaveItem[]): Promise<DeptManageResponse> {
    return firstValueFrom(this.http.post<DeptManageResponse>(SAVE_URL, items));
  }

  unify(request: DeptManageUnifyRequest): Promise<DeptManageResponse> {
    return firstValueFrom(this.http.post<DeptManageResponse>(UNIFY_URL, request));
  }
}
