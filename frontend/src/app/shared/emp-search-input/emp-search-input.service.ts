import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import type { AuthorizedDeptNode } from '../../pages/ess/ar-personal-list/ar-personal-list.service';

const LIST_URL = '/common/empSearch/api/list';
const DEPTS_URL = '/common/empSearch/api/depts';

/** Trạng thái làm việc (HR_EMPLOYEE.EMP_OFFICE). */
export const EMP_OFFICE_WORKING = '15119';
export const EMP_OFFICE_LEFT = '15120';

/** Một nhân viên trong popup - xem EmpSearchDto. */
export interface EmpSearchRow {
  personId: string;
  empId: string;
  localName: string;
  deptNo?: string;
  deptName?: string;
  positionName?: string;
  postGradeName?: string;
  empOffice?: string;
  statusName?: string;
}

export interface EmpSearchFilter {
  keyword?: string;
  deptNo?: string;
  /** 15119 = đang làm, 15120 = nghỉ việc, rỗng = tất cả. */
  status?: string;
  /** Chỉ module Cài đặt hệ thống mới cho phép tìm tài khoản admin (EMPID 1111*). */
  includeAdmin?: boolean;
  /** true = chỉ nhân viên thuộc phòng ban người đăng nhập được phân quyền. */
  authorizedOnly?: boolean;
}

@Injectable({ providedIn: 'root' })
export class EmpSearchInputService {
  private readonly http = inject(HttpClient);
  private deptCache: Promise<AuthorizedDeptNode[]> | null = null;

  search(filter: EmpSearchFilter): Promise<EmpSearchRow[]> {
    const params: Record<string, string> = {};
    if (filter.keyword?.trim()) params['keyword'] = filter.keyword.trim();
    if (filter.deptNo) params['deptNo'] = filter.deptNo;
    if (filter.status) params['status'] = filter.status;
    if (filter.includeAdmin) params['includeAdmin'] = 'true';
    if (filter.authorizedOnly) params['authorizedOnly'] = 'true';
    return firstValueFrom(this.http.get<EmpSearchRow[]>(LIST_URL, { params }));
  }

  /** Danh sách phòng ban (cache trong phiên - dùng chung cho mọi ô tìm kiếm). */
  getDepts(): Promise<AuthorizedDeptNode[]> {
    if (!this.deptCache) {
      this.deptCache = firstValueFrom(this.http.get<AuthorizedDeptNode[]>(DEPTS_URL)).catch((e) => {
        this.deptCache = null;
        throw e;
      });
    }
    return this.deptCache;
  }
}
