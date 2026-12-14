import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import {
  AuthorizedDeptNode,
  DataTablesResponse,
  ManageCountInfoEmpRow,
  ManageCountInfoFilter,
  ManageCountInfoSummary,
  SyCodeOption,
} from '../../../ess/manage-count-info-list/manage-count-info-list.service';

// Dùng lại các interface của màn hình ESS ManageCountInfoList (cùng DTO backend ManageCountInfoEmpDto).
export type { AuthorizedDeptNode, ManageCountInfoEmpRow, ManageCountInfoFilter, ManageCountInfoSummary, SyCodeOption };
export type { ManageCountItem } from '../../../ess/manage-count-info-list/manage-count-info-list.service';

const SUMMARY_URL = '/hrm/empinfo/api/employeeSearch/summary';
const LIST_URL = '/hrm/empinfo/api/employeeSearch/list';
const DEPARTMENTS_URL = '/hrm/empinfo/api/employeeSearch/departments';
const CODE_LIST_URL = '/sys/api/getCode/list';

/**
 * Service màn hình HR /hrm/empinfo/employeeSearch - xem HrEmployeeSearchController.
 * Giống ManageCountInfoListService nhưng gọi API toàn công ty (không giới hạn phòng ban phân quyền).
 */
@Injectable({ providedIn: 'root' })
export class EmployeeSearchService {
  private readonly http = inject(HttpClient);

  getSummary(filter: ManageCountInfoFilter): Promise<ManageCountInfoSummary> {
    return firstValueFrom(
      this.http.get<ManageCountInfoSummary>(SUMMARY_URL, { params: this.toHttpParams({ ...filter }) }),
    );
  }

  getPageList(
    filter: ManageCountInfoFilter,
    draw: number,
    start: number,
    length: number,
  ): Promise<DataTablesResponse<ManageCountInfoEmpRow>> {
    return firstValueFrom(
      this.http.get<DataTablesResponse<ManageCountInfoEmpRow>>(LIST_URL, {
        params: this.toHttpParams({ ...filter, draw: String(draw), start: String(start), length: String(length) }),
      }),
    );
  }

  getCodeList(parentCodeNo: string): Promise<SyCodeOption[]> {
    return firstValueFrom(this.http.get<SyCodeOption[]>(CODE_LIST_URL, { params: { parentCodeNo } }));
  }

  /** Toàn bộ phòng ban của công ty. */
  getDepartments(): Promise<AuthorizedDeptNode[]> {
    return firstValueFrom(this.http.get<AuthorizedDeptNode[]>(DEPARTMENTS_URL));
  }

  private toHttpParams(filter: Record<string, string | undefined>): Record<string, string> {
    const params: Record<string, string> = {};
    Object.keys(filter).forEach((key) => {
      const value = filter[key];
      if (value !== undefined && value !== null && value !== '') {
        params[key] = value;
      }
    });
    return params;
  }
}
