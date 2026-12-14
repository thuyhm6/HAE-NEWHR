import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export interface EvsResumeOption {
  seq?: string;
  resumeName?: string;
  /** 4 = đợt đã kết thúc (JSP cũ ẩn Thêm/Xóa/Lưu). */
  activity?: string;
}

export interface SyCodeOption {
  codeNo: string;
  codeName?: string;
  nameVi?: string;
}

export interface EvsGrade {
  seq?: string;
  resumeSeq?: string;
  evsType?: string;
  evsTypeName?: string;
  evsGrade?: string;
  evsGradeName?: string;
  isInclude?: string;
  startScore?: string;
  endScore?: string;
  score?: string;
  remark?: string;
  updatedBy?: string;
  updateDate?: string;
}

export interface EvsParamRow {
  seq?: string;
  resumeSeq?: string;
  paramType?: string;
  evsType?: string;
  codeNo?: string;
  codeName?: string;
  formula?: string;
  formulaName?: string;
  startStep?: string;
  startStepName?: string;
  evsScore?: string;
  updatedBy?: string;
  updateDate?: string;
  seqs?: string[];
}

export interface EvsParamObject {
  seq?: string;
  resumeSeq?: string;
  codeNo?: string;
  codeName?: string;
  formula?: string;
  formulaName?: string;
  isInclude?: string;
  evsGrade?: string;
  evsGradeName?: string;
  updatedBy?: string;
  updateDate?: string;
}

export interface EvsAffirmRule {
  seq?: string;
  resumeSeq?: string;
  evsStep?: string;
  evsStepName?: string;
  evsGroup?: string;
  evsGroupName?: string;
  ruleId?: string;
  ruleName?: string;
  updatedBy?: string;
  updateDate?: string;
}

const BASE_URL = '/evs/manage/api';

export interface ParamActionResponse {
  success?: boolean;
  messageKey?: string;
  message?: string;
}

/**
 * Tiêu chuẩn đánh giá (viewEvsParamPanel + viewEvsParamInfoList.jsp bản cũ). 7 tab dùng chung 1
 * "Tên đánh giá" (resumeSeq): Cấp đánh giá (EVS_GRADE), 4 loại tham số EVS_PARAM phân biệt bằng
 * paramType (ITEM/LIST/GROUP/FAMILY), Đối tượng đánh giá (EVS_PARAM_OBJECT), Người đánh giá
 * (EVS_AFFIRM_RULE). Như bản cũ: sửa trực tiếp trên lưới rồi "Lưu" các dòng đã sửa, tick chọn rồi
 * "Xóa" nhiều dòng; "Thêm" mở form riêng (bản cũ openOnRight FLAG=ADD) - ở đây là modal.
 */
@Injectable({ providedIn: 'root' })
export class EvsParamPanelService {
  private readonly http = inject(HttpClient);

  getResumeOptions(evsType: string): Promise<EvsResumeOption[]> {
    return firstValueFrom(this.http.get<EvsResumeOption[]>(`${BASE_URL}/resume/evsResumeList`, { params: { evsType } }));
  }

  getCodeList(parentCodeNo: string): Promise<SyCodeOption[]> {
    if (!parentCodeNo) return Promise.resolve([]);
    return firstValueFrom(this.http.get<SyCodeOption[]>('/sys/api/getCode/list', { params: { parentCodeNo } }));
  }

  getFormulaOptions(): Promise<SyCodeOption[]> {
    return firstValueFrom(this.http.get<SyCodeOption[]>(`${BASE_URL}/evsFormula/formulaOptions`));
  }

  getGroupOptions(resumeSeq: string): Promise<SyCodeOption[]> {
    if (!resumeSeq) return Promise.resolve([]);
    return firstValueFrom(this.http.get<SyCodeOption[]>(`${BASE_URL}/evsParam/groupOptions`, { params: { resumeSeq } }));
  }

  // ── Cấp đánh giá (EVS_GRADE) ──
  getGradeList(resumeSeq: string, evsType: string): Promise<EvsGrade[]> {
    return firstValueFrom(this.http.get<EvsGrade[]>(`${BASE_URL}/evsGrade/list`, { params: { resumeSeq, evsType } }));
  }
  saveGrade(rows: EvsGrade[]): Promise<ParamActionResponse> {
    return firstValueFrom(this.http.post<ParamActionResponse>(`${BASE_URL}/evsGrade/save`, rows));
  }
  deleteGrade(seqs: string[]): Promise<ParamActionResponse> {
    return firstValueFrom(this.http.post<ParamActionResponse>(`${BASE_URL}/evsGrade/delete`, { seqs }));
  }

  // ── EVS_PARAM (ITEM/LIST/GROUP/FAMILY) ──
  getParamList(resumeSeq: string, paramType: string, evsType: string): Promise<EvsParamRow[]> {
    return firstValueFrom(this.http.get<EvsParamRow[]>(`${BASE_URL}/evsParam/list`, { params: { resumeSeq, paramType, evsType } }));
  }
  saveParam(rows: EvsParamRow[]): Promise<ParamActionResponse> {
    return firstValueFrom(this.http.post<ParamActionResponse>(`${BASE_URL}/evsParam/save`, rows));
  }
  deleteParam(seqs: string[]): Promise<ParamActionResponse> {
    return firstValueFrom(this.http.post<ParamActionResponse>(`${BASE_URL}/evsParam/delete`, { seqs }));
  }

  // ── Đối tượng đánh giá (EVS_PARAM_OBJECT) ──
  getParamObjectList(resumeSeq: string, evsType: string): Promise<EvsParamObject[]> {
    return firstValueFrom(this.http.get<EvsParamObject[]>(`${BASE_URL}/evsParamObject/list`, { params: { resumeSeq, evsType } }));
  }
  saveParamObject(rows: EvsParamObject[]): Promise<ParamActionResponse> {
    return firstValueFrom(this.http.post<ParamActionResponse>(`${BASE_URL}/evsParamObject/save`, rows));
  }
  deleteParamObject(seqs: string[]): Promise<ParamActionResponse> {
    return firstValueFrom(this.http.post<ParamActionResponse>(`${BASE_URL}/evsParamObject/delete`, { seqs }));
  }

  // ── Người đánh giá (EVS_AFFIRM_RULE) ──
  getAffirmRuleList(resumeSeq: string): Promise<EvsAffirmRule[]> {
    return firstValueFrom(this.http.get<EvsAffirmRule[]>(`${BASE_URL}/evsAffirmRule/list`, { params: { resumeSeq } }));
  }
  saveAffirmRule(rows: EvsAffirmRule[]): Promise<ParamActionResponse> {
    return firstValueFrom(this.http.post<ParamActionResponse>(`${BASE_URL}/evsAffirmRule/save`, rows));
  }
  deleteAffirmRule(seqs: string[]): Promise<ParamActionResponse> {
    return firstValueFrom(this.http.post<ParamActionResponse>(`${BASE_URL}/evsAffirmRule/delete`, { seqs }));
  }
}
