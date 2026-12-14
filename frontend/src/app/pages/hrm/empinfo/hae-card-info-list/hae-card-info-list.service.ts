import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

/** Thông tin cơ bản trên thẻ (HaeCardDto.Base - port select "viewBaseInfoList"). */
export interface HaeCardBase {
  personId?: string;
  empId?: string;
  localName?: string;
  deptName?: string;
  team?: string;
  postGradeName?: string;
  mainBusiness?: string;
  dateStarted?: string;
  dateLeft?: string;
  promotionDay?: string;
  photoPath?: string;
  nationalityName?: string;
  dob?: string;
  height?: string;
  weight?: string;
  cellphone?: string;
  maritalStatus?: string;
  degreeName?: string;
  currentAddress?: string;
}

export interface HaeCardEducation {
  startDate?: string;
  endDate?: string;
  institutionName?: string;
  degreeName?: string;
  subject?: string;
}

export interface HaeCardWorkExperience {
  startDate?: string;
  endDate?: string;
  cpnyName?: string;
  duty?: string;
  position?: string;
}

export interface HaeCardFamily {
  famTypeName?: string;
  famName?: string;
  age?: string;
  famCompanyName?: string;
  occupation?: string;
}

export interface HaeCardEvaluation {
  evsYear?: string;
  firstHalf?: string;
  secondHalf?: string;
  ability?: string;
}

export interface HaeCardCertification {
  qualName?: string;
  qualLevel?: string;
  dateObtained?: string;
  validityDate?: string;
  qualInstitute?: string;
}

export interface HaeCardTraining {
  startDate?: string;
  endDate?: string;
  courseName?: string;
  evaResult?: string;
}

export interface HaeCardReward {
  rewardDate?: string;
  rewardType?: string;
  remarks?: string;
}

export interface HaeCardDiscipline {
  period?: string;
  punishName?: string;
  punishReason?: string;
}

export interface HaeCardAppointment {
  startDate?: string;
  transReason?: string;
  deptName?: string;
  postGradeName?: string;
  payStepName?: string;
}

/** Một thẻ nhân sự (HaeCardDto). */
export interface HaeCard {
  base?: HaeCardBase;
  educations?: HaeCardEducation[];
  workExperiences?: HaeCardWorkExperience[];
  families?: HaeCardFamily[];
  evaluations?: HaeCardEvaluation[];
  certifications?: HaeCardCertification[];
  trainings?: HaeCardTraining[];
  rewards?: HaeCardReward[];
  disciplines?: HaeCardDiscipline[];
  appointments?: HaeCardAppointment[];
}

/** Điều kiện tra cứu (HaeCardSearchDto). Danh sách nhiều giá trị gửi dạng "a,b,c"; ngày dạng DD/MM/YYYY. */
export interface HaeCardFilter {
  keyword?: string;
  deptNos?: string;
  sonFlag?: string;
  joinDateFrom?: string;
  joinDateTo?: string;
  leftDateFrom?: string;
  leftDateTo?: string;
  empOffices?: string;
  gradeNos?: string;
  empTypeCodes?: string;
}

export interface HaeCardListResponse {
  success: boolean;
  /** Tổng số nhân viên thỏa điều kiện. */
  total: number;
  /** true nếu số thẻ trả về đã bị cắt theo maxCards. */
  truncated: boolean;
  maxCards: number;
  cards: HaeCard[];
  messageKey?: string;
}

/** Danh mục SY_CODE dùng cho bộ lọc. */
export const HCV_EMP_OFFICE_PARENT_CODE = '15118';
export const HCV_EMP_OFFICE_DEFAULT_CODE = '15119';
export const HCV_EMP_TYPE_PARENT_CODE = '13864';
/** Chức vụ của HAE: JSP cũ ghép 2 nhóm cha '14015814','14015815'. */
export const HCV_GRADE_PARENT_CODES = ['14015814', '14015815'];

const LIST_URL = '/hrm/empinfo/api/haeCard/list';

/** Thẻ nhân sự HAE (/hrm/empinfo/viewHAECardInfoList) - xem HaeCardController. */
@Injectable({ providedIn: 'root' })
export class HaeCardInfoListService {
  private readonly http = inject(HttpClient);

  getCards(filter: HaeCardFilter): Promise<HaeCardListResponse> {
    const params: Record<string, string> = {};
    Object.entries(filter).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') params[key] = String(value);
    });
    return firstValueFrom(this.http.get<HaeCardListResponse>(LIST_URL, { params }));
  }
}
