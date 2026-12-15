import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

/** Một dòng kết quả (EmpInfoSearchRowDto) - mỗi trang chỉ dùng các cột của mình. */
export interface InfoSearchRow {
  personId?: string;
  empId?: string;
  localName?: string;
  deptName?: string;
  postGradeName?: string;
  empTypeName?: string;
  empOfficeName?: string;
  sexName?: string;
  dateStarted?: string;
  positionNoName?: string;
  mainBusinessName?: string;
  emerTypeName?: string;
  emerName?: string;
  mainLiaisonOffice?: string;
  emerPhone?: string;
  emerCellphone?: string;
  emerEmail?: string;
  emerAddress?: string;
  famTypeName?: string;
  famName?: string;
  age?: string;
  famBorndate?: string;
  famFamilyPhone?: string;
  famPhone?: string;
  famEducationName?: string;
  famCompanyName?: string;
  nationalityName?: string;
  ocupation?: string;
  startDate?: string;
  endDate?: string;
  cpnyName?: string;
  workAddress?: string;
  position?: string;
  payYear?: string;
  remark?: string;
  degreeName?: string;
  institutionName?: string;
  institutionNameEn?: string;
  finalDegree?: string;
  subject?: string;
  subjectEn?: string;
  qualName?: string;
  dateObtained?: string;
  validityDate?: string;
  qualLevel?: string;
  qualRemark?: string;
  qualInstitute?: string;
  promotionDay?: string;
  addressTypeName?: string;
  effectiveStartDate?: string;
  addressContent?: string;
  rewardTypeName?: string;
  rewardDate?: string;
  rewardCnpy?: string;
  reward?: string;
  rewardTypeCodeName?: string;
  punishCodeName?: string;
  faultTypeName?: string;
  punishDate?: string;
  punishDepartment?: string;
  punishReason?: string;
  paycutStartDate?: string;
  paycutEndDate?: string;
  releaseDate?: string;
  score?: string;
  remarks?: string;
  personnelCardInquiry?: string;
  dateLeft?: string;
  cellphone?: string;
  lizhiReasonName?: string;
}

/** Điều kiện tra cứu (EmpInfoSearchRequest). Mã nhiều giá trị gửi dạng "a,b,c"; ngày DD/MM/YYYY (học vấn MM/YYYY). */
export interface InfoSearchFilter {
  kind: string;
  keyword?: string;
  deptNo?: string;
  lowerDept?: string;
  postFamily?: string;
  gradeNo?: string;
  mainBusiness?: string;
  empTypeCode?: string;
  empOffice?: string;
  startDate?: string;
  endDate?: string;
  periodStart?: string;
  periodEnd?: string;
  typeCodes?: string;
  mainLiaisonOffice?: string;
  finalDegree?: string;
  famName?: string;
  cpnyName?: string;
  position?: string;
  institutionName?: string;
  subject?: string;
  qualName?: string;
  qualLevel?: string;
  addressContent?: string;
}

export interface InfoSearchImportResponse {
  success: boolean;
  messageKey?: string;
  message?: string;
  errors?: string[];
  count?: number;
}

const LIST_URL = '/hrm/empinfo/api/infoSearch/list';
const TEMPLATE_URL = '/hrm/empinfo/api/infoSearch/template';
const IMPORT_URL = '/hrm/empinfo/api/infoSearch/import';

/** API nhóm trang tra cứu /hrm/empinfo/*Search - backend HrEmpInfoSearchController. */
@Injectable({ providedIn: 'root' })
export class InfoSearchService {
  private readonly http = inject(HttpClient);

  search(filter: InfoSearchFilter): Promise<InfoSearchRow[]> {
    return firstValueFrom(this.http.post<InfoSearchRow[]>(LIST_URL, filter));
  }

  templateUrl(kind: string): string {
    return `${TEMPLATE_URL}/${encodeURIComponent(kind)}`;
  }

  importExcel(kind: string, file: File): Promise<InfoSearchImportResponse> {
    const form = new FormData();
    form.append('file', file);
    return firstValueFrom(this.http.post<InfoSearchImportResponse>(`${IMPORT_URL}/${encodeURIComponent(kind)}`, form));
  }
}
