import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

/** 1 dòng bậc lương (PA_GRADE_HAOFENG). Tháng dạng MMYYYY như dự án cũ. */
export interface HaoFengRow {
  seq: number;
  cpnyId?: string;
  postGradeNo?: string;
  postGradeName?: string;
  payStep?: string;
  payStepName?: string;
  startMonth?: string;
  endMonth?: string;
  basePay?: number | null;
  activity?: string;
}

export interface HaoFengFilter {
  postGradeNo?: string | null;
  payStep?: string | null;
  /** '' = tất cả, '1' = sử dụng, '0' = không sử dụng */
  activity: string;
}

export interface HaoFengPayStep {
  payStep: string;
  payStepName?: string;
}

export interface HaoFengAddItem {
  postGradeNo: string;
  payStep: string;
  startMonth: string;
  endMonth: string | null;
  basePay: number | null;
  activity: string;
}

export interface HaoFengSaveItem {
  seq: number;
  startMonth: string;
  endMonth: string | null;
  basePay: number | null;
}

export interface HaoFengResponse {
  success: boolean;
  messageKey?: string;
  message?: string;
  updated?: number;
}

const LIST_URL = '/pa/salaryCanShu/api/haoFeng/list';
const PAY_STEP_URL = '/pa/salaryCanShu/api/haoFeng/payStepList';
const ADD_URL = '/pa/salaryCanShu/api/haoFeng/add';
const SAVE_URL = '/pa/salaryCanShu/api/haoFeng/save';
const DISABLE_URL = '/pa/salaryCanShu/api/haoFeng/disable';

/** Chức vụ - SY_CODE cha 14015815 (ait:SelectSyCodeByCpnyID parentNo="14015815" bản cũ). */
export const HFS_POST_GRADE_PARENT_CODE = '14015815';

/**
 * Bậc lương (/pa/salaryCanShu/viewHaoFengSetList) - port từ pa/salaryCanShu/viewHaoFengSetList.jsp
 * + addHaoFengGuanLi.jsp dự án cũ. Backend: PaHaoFengController.
 */
@Injectable({ providedIn: 'root' })
export class PaHaoFengSetService {
  private readonly http = inject(HttpClient);

  getList(filter: HaoFengFilter): Promise<HaoFengRow[]> {
    // activity luôn gửi (kể cả rỗng = tất cả); bỏ trống -> backend mặc định '1'
    const params: Record<string, string> = { activity: filter.activity ?? '' };
    if (filter.postGradeNo) params['postGradeNo'] = filter.postGradeNo;
    if (filter.payStep) params['payStep'] = filter.payStep;
    return firstValueFrom(this.http.get<HaoFengRow[]>(LIST_URL, { params }));
  }

  getPayStepList(postGradeNo: string): Promise<HaoFengPayStep[]> {
    return firstValueFrom(this.http.get<HaoFengPayStep[]>(PAY_STEP_URL, { params: { postGradeNo } }));
  }

  add(item: HaoFengAddItem): Promise<HaoFengResponse> {
    return firstValueFrom(this.http.post<HaoFengResponse>(ADD_URL, item));
  }

  save(items: HaoFengSaveItem[]): Promise<HaoFengResponse> {
    return firstValueFrom(this.http.post<HaoFengResponse>(SAVE_URL, { items }));
  }

  disable(seqs: number[]): Promise<HaoFengResponse> {
    return firstValueFrom(this.http.post<HaoFengResponse>(DISABLE_URL, seqs));
  }
}
