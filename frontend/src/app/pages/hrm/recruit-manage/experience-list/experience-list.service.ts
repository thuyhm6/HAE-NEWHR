import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export interface ExperienceRow {
  seq?: string;
  personId?: string;
  startDate?: string;
  transCodeName?: string;
  transResourceName?: string;
  localName?: string;
  empId?: string;
  deptName?: string;
  empTypeCodeName?: string;
  postGradeNoName?: string;
  mainBusinessName?: string;
  empOfficeName?: string;
  remark?: string;
}

/** Điều kiện tìm kiếm - ngày dạng DD/MM/YYYY. */
export interface ExperienceFilter {
  personId?: string | null;
  keyword?: string;
  startDate?: string;
  endDate?: string;
  transCodes?: string[];
  transReasons?: string[];
  deptNo?: string | null;
  sonFlag?: string;
  postFamilies?: string[];
  empTypeCodes?: string[];
  empOffices?: string[];
  startDateJoin?: string;
  endDateJoin?: string;
}

export interface EmpLookupRow {
  personId?: string;
  empId?: string;
  localName?: string;
  deptName?: string;
  postGradeNoName?: string;
  empOfficeName?: string;
}

const LIST_URL = '/hrm/recruitManage/api/experience/list';
const EMP_LOOKUP_URL = '/hrm/recruitManage/api/experience/empLookup';

/**
 * Tra cứu quyết định (viewExperienceList) - port từ RecruitManageCtroller#viewExperienceList
 * dự án cũ. Xem HrRecruitResumeController.
 */
@Injectable({ providedIn: 'root' })
export class ExperienceListService {
  private readonly http = inject(HttpClient);

  getList(filter: ExperienceFilter): Promise<ExperienceRow[]> {
    return firstValueFrom(this.http.post<ExperienceRow[]>(LIST_URL, filter));
  }

  lookupEmployees(keyword: string): Promise<EmpLookupRow[]> {
    return firstValueFrom(this.http.get<EmpLookupRow[]>(EMP_LOOKUP_URL, { params: { keyword } }));
  }
}
