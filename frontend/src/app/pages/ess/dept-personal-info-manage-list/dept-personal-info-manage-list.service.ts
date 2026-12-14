import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { toParams } from '../manage-emp-position-info-list/manage-emp-position-info-list.service';

/** Thẻ nhân viên - port select "getOtPersonManageList" (sqlDeptPer.xml) bản cũ. */
export interface DeptPersonalInfoRow {
  personId?: string;
  empId?: string;
  localName?: string;
  costCenter?: string;
  headDepartment?: string;
  mainBusiness?: string;
  positionNo?: string;
  empTypeName?: string;
  dateStarted?: string;
  workAge?: string;
  workAgeMonth?: string;
  degreeName?: string;
  photoPath?: string;
}

export interface DeptPersonalInfoFilter {
  deptNo?: string;
  keyword?: string;
  empTypeCode?: string;
  empOffice?: string;
  nationalityCode?: string;
}

const LIST_URL = '/ess/viewDept/api/deptPersonalInfoManage/list';

/** API trang Thông tin nhân sự phòng ban (/ess/viewDept/viewDeptPersonalInfoManageList) - xem EssViewDeptController. */
@Injectable({ providedIn: 'root' })
export class DeptPersonalInfoManageListService {
  private readonly http = inject(HttpClient);

  getList(filter: DeptPersonalInfoFilter): Promise<DeptPersonalInfoRow[]> {
    return firstValueFrom(this.http.get<DeptPersonalInfoRow[]>(LIST_URL, { params: toParams(filter) }));
  }
}
