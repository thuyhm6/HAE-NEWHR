import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export interface AttendanceKeeperRow {
  personId: string;
  empId?: string;
  localName?: string;
  deptName?: string;
  createDate?: string;
  createdName?: string;
  modifyYn?: string;
}

export interface AttendanceKeeperFilter {
  keyword?: string;
  deptNo?: string;
  empOffice?: string;
}

export interface KeeperDeptNode {
  deptNo: string;
  parentDeptNo?: string;
  deptName?: string;
  deptLevel?: number;
  checked?: number;
}

export interface AttendanceKeeperSaveRequest {
  personId: string;
  deptNos: string[];
  edit: boolean;
}

export interface AttendanceKeeperSaveResponse {
  success: boolean;
  messageKey?: string;
  message?: string;
}

const LIST_URL = '/ar/attendanceSettings/api/attendanceKeeper/list';
const DEPT_TREE_URL = '/ar/attendanceSettings/api/attendanceKeeper/deptTree';
const SAVE_URL = '/ar/attendanceSettings/api/attendanceKeeper/save';
const DELETE_URL = '/ar/attendanceSettings/api/attendanceKeeper/delete';

/** Người chấm công - xem ArSupervisorController. */
@Injectable({ providedIn: 'root' })
export class AttendanceKeeperService {
  private readonly http = inject(HttpClient);

  getList(filter: AttendanceKeeperFilter): Promise<AttendanceKeeperRow[]> {
    const params: Record<string, string> = {};
    Object.entries(filter).forEach(([k, v]) => {
      if (v) params[k] = v;
    });
    return firstValueFrom(this.http.get<AttendanceKeeperRow[]>(LIST_URL, { params }));
  }

  getDeptTree(personId?: string | null): Promise<KeeperDeptNode[]> {
    const params: Record<string, string> = personId ? { personId } : {};
    return firstValueFrom(this.http.get<KeeperDeptNode[]>(DEPT_TREE_URL, { params }));
  }

  save(request: AttendanceKeeperSaveRequest): Promise<AttendanceKeeperSaveResponse> {
    return firstValueFrom(this.http.post<AttendanceKeeperSaveResponse>(SAVE_URL, request));
  }

  delete(personId: string): Promise<AttendanceKeeperSaveResponse> {
    return firstValueFrom(this.http.post<AttendanceKeeperSaveResponse>(DELETE_URL, null, { params: { personId } }));
  }
}
