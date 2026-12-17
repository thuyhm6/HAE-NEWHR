import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

/** Thông tin cơ bản + cá nhân (PersonalInfoEssDtos.BasicInfo). */
export interface PieBasicInfo {
  personId?: string;
  empId?: string;
  localName?: string;
  englishName?: string;
  deptName?: string;
  postGradeName?: string;
  mainBusinessName?: string;
  positionName?: string;
  costCenterName?: string;
  payStepName?: string;
  empTypeName?: string;
  headDepartment?: string;
  dateStarted?: string;
  empOfficeName?: string;
  experience?: string;
  workTime?: string;
  workTimeMonth?: string;
  photoPath?: string;
  idcardNo?: string;
  idcardStartDate?: string;
  issuingAuthority?: string;
  regPlace?: string;
  dob?: string;
  age?: string;
  ageMonth?: string;
  origin?: string;
  sexName?: string;
  institutionName?: string;
  degreeName?: string;
  nationalityName?: string;
  nationName?: string;
  cellphone?: string;
  emailSecond?: string;
  maritalStatusName?: string;
  weddingDate?: string;
  existSingleName?: string;
  singId?: string;
  officePhone?: string;
  email?: string;
  homePhone?: string;
  height?: string;
  weight?: string;
  residentialDistinctionName?: string;
  /** 3 trường chỉ trang HRM (/hrm/empinfo/viewPersonalInfo) hiển thị. */
  taxCode?: string;
  workShiftName?: string;
  workAsName?: string;
  /** Ngày thăng chức tiêu chuẩn (HR_EMPLOYEE.PROMOTION_DAY, DD/MM/YYYY). */
  promotionDay?: string;
}

export interface PieMenuTab {
  menuNo: string;
  menuCode?: string;
  menuName?: string;
}

export interface PieEmergency {
  recordNo?: string;
  emerTypeName?: string;
  emerName?: string;
  emerPhone?: string;
  emerPhoneSecond?: string;
  emerEmail?: string;
  mainLiaisonOffice?: string;
  emerAddress?: string;
}

export interface PieAddress {
  recordNo?: string;
  addressTypeName?: string;
  effectiveStartDate?: string;
  addressContent?: string;
}

export interface PieFamily {
  recordNo?: string;
  famTypeName?: string;
  famName?: string;
  famBorndate?: string;
  famPhone?: string;
  famEmail?: string;
  famCompanyName?: string;
  famEducationName?: string;
  famAddress?: string;
}

export interface PieStartPoint {
  recordNo?: string;
  startDate?: string;
  transCodeName?: string;
  transResourceName?: string;
  deptName?: string;
  postGradeName?: string;
  mainBusinessName?: string;
  empOfficeName?: string;
  empTypeName?: string;
  headDepartmentName?: string;
  positionName?: string;
  costCenterName?: string;
  /** ID mã chi phí - chỉ trang HRM hiển thị. */
  costCenter?: string;
  remark?: string;
}

export interface PieContract {
  recordNo?: string;
  contractTypeName?: string;
  totalPeriod?: string;
  startContractDate?: string;
  endContractDate?: string;
}

export interface PieExperience {
  recordNo?: string;
  cpnyName?: string;
  startDate?: string;
  endDate?: string;
  deptName?: string;
  payYear?: string;
  resignReason?: string;
  remark?: string;
}

export interface PieEducation {
  recordNo?: string;
  institutionName?: string;
  degreeName?: string;
  subject?: string;
  startDate?: string;
  endDate?: string;
}

export interface PieQualification {
  recordNo?: string;
  qualName?: string;
  qualLevel?: string;
  dateObtained?: string;
  validityDate?: string;
  qualCardNo?: string;
  qualInstitute?: string;
}

export interface PieLanguage {
  recordNo?: string;
  languageType?: string;
  combinedName?: string;
  listenName?: string;
  sayName?: string;
  readName?: string;
  writeName?: string;
}

export interface PieTrain {
  recordNo?: string;
  trainAddress?: string;
  trainDiffName?: string;
  courseName?: string;
  trainFormName?: string;
  impleStartDate?: string;
  impleEndDate?: string;
  evaResult?: string;
  /** Người/ngày cập nhật - chỉ trang HRM hiển thị. */
  updateById?: string;
  updateByName?: string;
  updateDate?: string;
}

export interface PieReward {
  recordNo?: string;
  rewardTypeName?: string;
  rewardDate?: string;
  rewardCnpy?: string;
  reward?: string;
}

export interface PiePunishment {
  recordNo?: string;
  punishDate?: string;
  punishCodeName?: string;
  releaseDate?: string;
  punishDepartment?: string;
  paycutStartDate?: string;
  paycutEndDate?: string;
}

export interface PieEvsResult {
  evsYear?: string;
  [month: string]: string | undefined;
}

export interface PieSpecialMatter {
  recordNo?: string;
  registrationDate?: string;
  inforDisName?: string;
  generationTitle?: string;
  updatedBy?: string;
  updatedIp?: string;
  updateDate?: string;
}

export interface PiePassport {
  recordNo?: string;
  relationName?: string;
  relation?: string;
  certificateTypeName?: string;
  certificateNum?: string;
  certificateDate?: string;
  officeName?: string;
  remark?: string;
}

/** Toàn bộ dữ liệu trang (PersonalInfoEssDtos.Detail). */
export interface PieDetail {
  /** true = người đăng nhập là HR (chỉ trang HRM). */
  canEdit?: boolean;
  personInfo?: PieBasicInfo | null;
  menuList: PieMenuTab[];
  emergencyList: PieEmergency[];
  addressList: PieAddress[];
  familyList: PieFamily[];
  startPointList: PieStartPoint[];
  contractList: PieContract[];
  experienceList: PieExperience[];
  educationList: PieEducation[];
  qualificationList: PieQualification[];
  languageList: PieLanguage[];
  trainList: PieTrain[];
  rewardList: PieReward[];
  punishmentList: PiePunishment[];
  evsList: PieEvsResult[];
  specialMatterList: PieSpecialMatter[];
  passportList: PiePassport[];
}

export interface PieEmployeeSearchResult {
  personId?: string;
  empId?: string;
  localName?: string;
  deptName?: string;
  position?: string;
  positionName?: string;
}

const DETAIL_URL = '/ess/viewDept/api/personalInfoEss/detail';
/** Trang HRM /hrm/empinfo/viewPersonalInfo (HrEmpinfoController#getPersonalInfoDetail) - cùng dữ liệu. */
const HRM_DETAIL_URL = '/hrm/empinfo/api/personalInfo/detail';

/** ess = /ess/viewDept/viewPersonalInfoEss, hrm = /hrm/empinfo/viewPersonalInfo. */
export type PieMode = 'ess' | 'hrm';
const EMPLOYEE_SEARCH_URL = '/hrm/empinfo/api/employee/search';

/**
 * Hồ sơ tổng hợp (/ess/viewDept/viewPersonalInfoEss) - 1 request lấy toàn bộ dữ liệu giống
 * viewDeptPerCtroller#getPersonalInfo dự án cũ; tìm nhân viên dùng lại API /hrm/empinfo/api/employee/search
 * (thay cho popup viewEmpInfoListTanchu cũ).
 */
@Injectable({ providedIn: 'root' })
export class PersonalInfoEssService {
  private readonly http = inject(HttpClient);

  getDetail(personId?: string | null, mode: PieMode = 'ess'): Promise<PieDetail> {
    const url = mode === 'hrm' ? HRM_DETAIL_URL : DETAIL_URL;
    return firstValueFrom(
      this.http.get<PieDetail>(url, { params: personId ? { personId } : {} }),
    );
  }

  searchEmployees(keyword: string): Promise<PieEmployeeSearchResult[]> {
    return firstValueFrom(
      this.http.get<PieEmployeeSearchResult[]>(EMPLOYEE_SEARCH_URL, { params: { keyword } }),
    );
  }
}
