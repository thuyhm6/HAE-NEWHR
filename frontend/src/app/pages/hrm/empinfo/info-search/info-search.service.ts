import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

/** Một dòng kết quả (EmpInfoSearchRowDto) - mỗi trang chỉ dùng các cột của mình. */
export interface InfoSearchRow {
  /** Khóa bản ghi để Sửa/Xóa (grade/retire = PERSON_ID, compliance = NO). */
  recordNo?: string;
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
  // ForeignLanguageSearch
  languageTypeName?: string;
  combinedName?: string;
  issuedDate?: string;
  expiryDate?: string;
  say?: string;
  fileNo?: string;
  fileName?: string;
  createDate?: string;
  // ComplianceSearch
  team?: string;
  part?: string;
  cell?: string;
  positionName?: string;
  year?: string;
  activityName?: string;
  signedTime?: string;
  ip?: string;
  commitNo?: string;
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
  /** ComplianceSearch: loại cam kết (SY_CODE 123221) + năm YYYY. */
  activity?: string;
  year?: string;
}

/** Tải file đính kèm ESS_FILE theo FILE_NO (EssEmpInfoController#downloadFile). */
export const ESS_FILE_DOWNLOAD_URL = '/ess/empinfo/api/files/download/';

export interface InfoSearchImportResponse {
  success: boolean;
  messageKey?: string;
  message?: string;
  errors?: string[];
  count?: number;
}

/**
 * Bản ghi Thêm/Sửa (EmpInfoRecordDto) - modal dùng chung. Ngày DD/MM/YYYY (học vấn MM/YYYY); mã danh mục = CODE_NO; cờ Y/N.
 */
export interface InfoRecord {
  kind: string;
  recordNo?: string | null;
  personId?: string;
  empId?: string;
  localName?: string;
  deptName?: string;
  emerTypeCode?: string;
  emerName?: string;
  mainLiaisonOffice?: string;
  emerPhone?: string;
  emerCellphone?: string;
  emerEmail?: string;
  emerAddress?: string;
  famTypeCode?: string;
  famName?: string;
  famBorndate?: string;
  gender?: string;
  famPhone?: string;
  famFamilyPhone?: string;
  famEducation?: string;
  ocupation?: string;
  famCompanyName?: string;
  startDate?: string;
  endDate?: string;
  cpnyName?: string;
  position?: string;
  payYear?: string;
  workAddress?: string;
  remark?: string;
  degreeCode?: string;
  institutionName?: string;
  institutionNameEn?: string;
  subject?: string;
  subjectEn?: string;
  finalDegree?: string;
  qualName?: string;
  dateObtained?: string;
  validityDate?: string;
  qualLevel?: string;
  qualInstitute?: string;
  qualRemark?: string;
  addressType?: string;
  effectiveStartDate?: string;
  addressContent?: string;
  rewardType?: string;
  rewardDate?: string;
  rewardCnpy?: string;
  reward?: string;
  rewardTypeCode?: string;
  punishCode?: string;
  punishDate?: string;
  punishDepartment?: string;
  paycutStartDate?: string;
  paycutEndDate?: string;
  releaseDate?: string;
  punishReason?: string;
  score?: string;
  remarks?: string;
  personnelCardInquiry?: string;
  languageType?: string;
  combined?: string;
  issuedDate?: string;
  expiryDate?: string;
  say?: string;
  fileNo?: string;
  fileName?: string;
  // Các trường bổ sung cho trang hồ sơ /hrm/empinfo/viewPersonalInfo (*Name chỉ để hiển thị).
  emerPhoneSecond?: string;
  famEmail?: string;
  famAddress?: string;
  workDeptName?: string;
  qualCardNo?: string;
  listen?: string;
  read?: string;
  write?: string;
  englishName?: string;
  deptNo?: string;
  deptNoName?: string;
  postFamily?: string;
  postFamilyName?: string;
  postGradeNo?: string;
  postGradeName?: string;
  mainBusiness?: string;
  mainBusinessName?: string;
  positionNo?: string;
  positionName?: string;
  costCenter?: string;
  costCenterName?: string;
  payStepNo?: string;
  payStepName?: string;
  empTypeCode?: string;
  empTypeName?: string;
  workShift?: string;
  workShiftName?: string;
  workAs?: string;
  workAsName?: string;
  dateStarted?: string;
  promotionDay?: string;
  transCode?: string;
  transCodeName?: string;
  transResource?: string;
  transResourceName?: string;
  empOfficeName?: string;
  idcardNo?: string;
  idcardStartDate?: string;
  issuingAuthority?: string;
  regPlace?: string;
  dob?: string;
  origin?: string;
  sexCode?: string;
  nationalityCode?: string;
  nationCode?: string;
  cellphone?: string;
  emailSecond?: string;
  maritalStatusCode?: string;
  weddingDate?: string;
  homePhone?: string;
  officePhone?: string;
  email?: string;
  height?: string;
  weight?: string;
  residentialDistinction?: string;
  taxCode?: string;
  contractTypeCode?: string;
  totalPeriod?: string;
  courseName?: string;
  trainAddress?: string;
  evaResult?: string;
  registrationDate?: string;
  inforDisCode?: string;
  generationTitle?: string;
  specialContent?: string;
  relationName?: string;
  relation?: string;
  certificateTypeCode?: string;
  certificateNum?: string;
  certificateDate?: string;
  officeCode?: string;
}

/** Bậc lương theo chức vụ. */
export interface PayStepOption {
  payStep: string;
  payStepName?: string;
}

export interface InfoRecordResponse {
  success: boolean;
  messageKey?: string;
  message?: string;
  recordNo?: string;
  count?: number;
}

const LIST_URL = '/hrm/empinfo/api/infoSearch/list';
const RECORD_URL = '/hrm/empinfo/api/infoSearch/record';
const TEMPLATE_URL = '/hrm/empinfo/api/infoSearch/template';
const IMPORT_URL = '/hrm/empinfo/api/infoSearch/import';
/** Dùng lại API bậc lương của trang HaoFeng (PaHaoFengController#getPayStepList). */
const PAY_STEP_URL = '/pa/salaryCanShu/api/haoFeng/payStepList';

/** API nhóm trang tra cứu /hrm/empinfo/*Search - backend HrEmpInfoSearchController. */
@Injectable({ providedIn: 'root' })
export class InfoSearchService {
  private readonly http = inject(HttpClient);

  search(filter: InfoSearchFilter): Promise<InfoSearchRow[]> {
    return firstValueFrom(this.http.post<InfoSearchRow[]>(LIST_URL, filter));
  }

  /** Chi tiết 1 bản ghi để mở modal Sửa. */
  getRecord(kind: string, recordNo: string): Promise<InfoRecord> {
    return firstValueFrom(this.http.get<InfoRecord>(RECORD_URL, { params: { kind, recordNo } }));
  }

  getPayStepList(postGradeNo: string): Promise<PayStepOption[]> {
    return firstValueFrom(this.http.get<PayStepOption[]>(PAY_STEP_URL, { params: { postGradeNo } }));
  }

  /** Thêm (recordNo rỗng) / Sửa - multipart: "data" JSON + "file" tùy chọn (file chứng chỉ ngoại ngữ). */
  saveRecord(record: InfoRecord, file?: File | null): Promise<InfoRecordResponse> {
    const form = new FormData();
    form.append('data', new Blob([JSON.stringify(record)], { type: 'application/json' }));
    if (file) form.append('file', file);
    return firstValueFrom(this.http.post<InfoRecordResponse>(`${RECORD_URL}/save`, form));
  }

  /** Xóa các dòng đã tick. */
  deleteRecords(kind: string, recordNos: string[]): Promise<InfoRecordResponse> {
    return firstValueFrom(
      this.http.post<InfoRecordResponse>(`${RECORD_URL}/delete/${encodeURIComponent(kind)}`, { recordNos }),
    );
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
