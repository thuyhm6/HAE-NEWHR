import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

/** Dòng danh sách - port cột bảng ManageEmpPositionInfoList.jsp (select "ManageEmpPositionInfoList" bản cũ). */
export interface ManageEmpPositionInfoDto {
  personId?: string;
  empId?: string;
  localName?: string;
  team?: string;
  part?: string;
  cell?: string;
  workShiftName?: string;
  workAsName?: string;
  mainBusiness?: string;
  positionName?: string;
  rank?: string;
  postFamily?: string;
  degreeName?: string;
  gender?: string;
  dob?: string;
  dateStarted?: string;
  startTimeMax?: string;
  dateLeft?: string;
  cellphone?: string;
  email?: string;
  address?: string;
  managerEmpName?: string;
  startDateLeft?: string;
  endDateLeft?: string;
}

/** Bộ lọc - tên field form bản cũ: seach_DEPT_NO, seach_KEY, seach_EMP_TYPE_CODE, seach_EMP_OFFICE, DATE_FROM_STARTED... */
export interface ManageEmpPositionFilter {
  deptNo?: string;
  keyword?: string;
  empTypeCode?: string;
  empOffice?: string;
  /** yyyy/MM/dd */
  dateFromStarted?: string;
  dateToStarted?: string;
  atTheDate?: string;
  nationalityCode?: string;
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

const LIST_URL = '/ess/viewDept/api/manageEmpPositionInfo/list';
const EXPORT_URL = '/ess/viewDept/api/manageEmpPositionInfo/export';
const CODE_LIST_URL = '/sys/api/getCode/list';
const AUTHORIZED_DEPTS_URL = '/ar/attendanceSettings/api/arSupervisor/authorized-departments';

/** API trang Chức vụ nhân viên (/ess/viewDept/ManageEmpPositionInfoList) - xem EssViewDeptController. */
@Injectable({ providedIn: 'root' })
export class ManageEmpPositionInfoService {
  private readonly http = inject(HttpClient);

  getList(filter: ManageEmpPositionFilter): Promise<ManageEmpPositionInfoDto[]> {
    return firstValueFrom(this.http.get<ManageEmpPositionInfoDto[]>(LIST_URL, { params: toParams(filter) }));
  }

  /** Xuất Excel theo file mẫu 143 / 357 / 362, cùng điều kiện lọc với danh sách. */
  exportExcel(template: string, filter: ManageEmpPositionFilter): Promise<Blob> {
    return firstValueFrom(this.http.get(EXPORT_URL, { params: { ...toParams(filter), template }, responseType: 'blob' }));
  }

  getCodeList(parentCodeNo: string): Promise<SyCodeOption[]> {
    return firstValueFrom(this.http.get<SyCodeOption[]>(CODE_LIST_URL, { params: { parentCodeNo } }));
  }

  getAuthorizedDepartments(): Promise<AuthorizedDeptNode[]> {
    return firstValueFrom(this.http.get<AuthorizedDeptNode[]>(AUTHORIZED_DEPTS_URL));
  }
}

/** Bỏ các giá trị rỗng khỏi query string. */
export function toParams(filter: object): Record<string, string> {
  const params: Record<string, string> = {};
  Object.entries(filter).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') params[k] = String(v);
  });
  return params;
}
