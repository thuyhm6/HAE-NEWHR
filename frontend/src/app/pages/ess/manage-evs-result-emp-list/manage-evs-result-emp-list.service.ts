import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export interface ManageEvsResultEmpDto {
  empId?: string;
  localName?: string;
  deptNo?: string;
  deptName?: string;
  evsYear?: string;
  /** Nửa năm đầu */
  evsMonth6?: string;
  /** Nửa năm sau */
  evsMonth12?: string;
  /** Đánh giá thành tích năm */
  evsYearEv?: string;
  /** Năng lực */
  evsMonth13?: string;
}

export interface ManageEvsResultEmpFilter {
  keyword?: string;
  deptNo?: string;
  year?: string;
  empOffice?: string;
}

export interface SyCodeOption {
  codeNo: string;
  codeName?: string;
  nameVi?: string;
}

export interface AuthorizedDeptNode {
  id: string;
  text: string;
  parent: string;
}

const LIST_URL = '/ess/viewDept/api/manageEvsResultEmp/list';
const CODE_LIST_URL = '/sys/api/getCode/list';
const AUTHORIZED_DEPTS_URL = '/ar/attendanceSettings/api/arSupervisor/authorized-departments';

/**
 * Service màn hình Kết quả đánh giá nhân viên phòng ban (viewManageEvsResultEmpList) -
 * port từ viewDeptPerCtroller#viewManageEvsResultEmpList (dự án cũ).
 */
@Injectable({ providedIn: 'root' })
export class ManageEvsResultEmpListService {
  private readonly http = inject(HttpClient);

  getList(filter: ManageEvsResultEmpFilter): Promise<ManageEvsResultEmpDto[]> {
    return firstValueFrom(
      this.http.get<ManageEvsResultEmpDto[]>(LIST_URL, { params: this.toHttpParams({ ...filter }) }),
    );
  }

  getCodeList(parentCodeNo: string): Promise<SyCodeOption[]> {
    return firstValueFrom(this.http.get<SyCodeOption[]>(CODE_LIST_URL, { params: { parentCodeNo } }));
  }

  getAuthorizedDepartments(): Promise<AuthorizedDeptNode[]> {
    return firstValueFrom(this.http.get<AuthorizedDeptNode[]>(AUTHORIZED_DEPTS_URL));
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
