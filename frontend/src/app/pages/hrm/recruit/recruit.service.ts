import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

/**
 * Service dùng chung cho các trang tuyển dụng /hrm/recruit/* (port từ dự án cũ Hanwha_HAE):
 * addRecPageHub, resumeSelection, resumeSearch, interviewSchedule, interviewProcess, recHrConfirm.
 * Backend: HrRecruitController.
 */

const BASE = '/hrm/recruit/api';
const REC_PAGE_LIST_URL = `${BASE}/recPage/list`;
const REC_PAGE_DETAIL_URL = `${BASE}/recPage/detail`;
const REC_PAGE_SAVE_URL = `${BASE}/recPage/save`;
const REC_PAGE_DELETE_URL = `${BASE}/recPage/delete`;
const REC_FILE_UPLOAD_URL = `${BASE}/recPage/file/upload`;
const REC_FILE_UPLOAD_BATCH_URL = `${BASE}/recPage/file/uploadBatch`;
const REC_IMPORT_URL = `${BASE}/recPage/import`;
const RESUME_SELECTION_LIST_URL = `${BASE}/resumeSelection/list`;
const RESUME_SELECTION_UPDATE_URL = `${BASE}/resumeSelection/updateType`;
const RESUME_SEARCH_LIST_URL = `${BASE}/resumeSearch/list`;
const SCHEDULE_LIST_URL = `${BASE}/interviewSchedule/list`;
const SCHEDULE_INTERVIEWER_URL = `${BASE}/interviewSchedule/interviewers`;
const SCHEDULE_SAVE_URL = `${BASE}/interviewSchedule/save`;
const PROCESS_LIST_URL = `${BASE}/interviewProcess/list`;
const PROCESS_APPROVE_URL = `${BASE}/interviewProcess/approve`;
const AFFIRM_LIST_URL = `${BASE}/interview/affirmList`;
const HR_CONFIRM_LIST_URL = `${BASE}/recHrConfirm/list`;
const HR_CONFIRM_URL = `${BASE}/recHrConfirm/confirm`;

/** Tải file CV của hồ sơ (GET, mở trực tiếp). */
export const REC_FILE_DOWNLOAD_URL = `${BASE}/recPage/file/download`;
/** File mẫu import hồ sơ ứng viên (.xlsx). */
export const REC_TEMPLATE_URL = `${BASE}/recPage/template`;
/** SQL Master xuất Excel danh sách hồ sơ (exportLOtImportExcel?SQL_SEQMEAN=345 bản cũ). */
export const REC_EXPORT_SQL_SEQ = '345';

/** Mã cha SY_CODE dùng trong các trang tuyển dụng (giống ait:SelectSyCodeByCpnyID bản cũ). */
export const REC_CODE = {
  sex: '1324',
  nationality: '870',
  marital: '1709',
  finalEdu: '13769',
  graduationAchievement: '14014324',
  languageAbility: '14015514',
  postType: '90000339',
  /** Phỏng vấn hay chưa: 14893 = đã PV, 14894 = chưa PV. */
  interviewed: '14892',
} as const;

export interface RecEmployeeRow {
  recEmployeeNo: string;
  recInterviewNo?: string | null;
  recAffirmNo?: string | null;
  empName?: string;
  certNumber?: string;
  empTelphone?: string;
  empAddress?: string;
  idcardStartDate?: string;
  idcardAddress?: string;
  sexCode?: string;
  sexName?: string;
  nationalityCode?: string;
  nationalityName?: string;
  maritalStatusCode?: string;
  maritalStatusName?: string;
  empBirthday?: string;
  age?: string;
  finalSchool?: string;
  finalEduCode?: string;
  finalEduName?: string;
  subject?: string;
  finalGradDate?: string;
  graduationAchievement?: string;
  graduationAchievementName?: string;
  averageScore?: string;
  languageAbility?: string;
  languageAbilityName?: string;
  postTypeName?: string;
  workExperience?: string;
  oldCompany?: string;
  workDuty?: string;
  interviewPeriod?: string;
  interviewTime?: string;
  interviewAddress?: string;
  filePath?: string;
  fileName?: string;
  recType?: string;
  interviewStatus?: string;
  finalConfirm?: string;
  finalRemark?: string;
  affirmFlag?: string;
  affirmRemark?: string;
  score?: string;
  createDate?: string;
  createdBy?: string;
  createdName?: string;
  updateDate?: string;
  updatedBy?: string;
  updatedName?: string;
}

/** Điều kiện tra cứu (các field "seach_*" của form JSP cũ, đã bỏ tiền tố). */
export interface RecSearchFilter {
  key?: string;
  postTypeCode?: string;
  finalEduCode?: string;
  languageAbility?: string;
  certNumber?: string;
  empTelphone?: string;
  oldCompany?: string;
  type?: string;
  mianyn?: string;
  interview?: string;
  startAverageScore?: string;
  endAverageScore?: string;
  graduationAchievement?: string;
  concount?: string;
  eqOrMore?: string;
  /** dd/MM/yyyy */
  interviewPeriod?: string;
  interStatus?: string;
  finalConfirm?: string;
}

export interface RecEmployeeSaveItem {
  recEmployeeNo?: string | null;
  empName: string;
  empTelphone: string;
  certNumber?: string | null;
  idcardStartDate?: string | null;
  idcardAddress?: string | null;
  empBirthday?: string | null;
  empAddress?: string | null;
  sexCode?: string | null;
  nationalityCode?: string | null;
  maritalStatusCode?: string | null;
  finalSchool?: string | null;
  finalEduCode?: string | null;
  subject?: string | null;
  finalGradDate?: string | null;
  graduationAchievement?: string | null;
  averageScore?: string | null;
  languageAbility?: string | null;
  workDuty?: string | null;
  interviewPeriod?: string | null;
  oldCompany?: string | null;
  filePath?: string | null;
  fileName?: string | null;
}

export interface RecInterviewer {
  personId: string;
  empid?: string;
  localName?: string;
  deptName?: string;
  postGradeName?: string;
  officePhone?: string;
  affirmLevel?: string;
  affirmFlag?: string;
  score?: string;
  affirmRemark?: string;
}

export interface RecScheduleSaveItem {
  candidates: { recEmployeeNo: string; interviewTime?: string | null; interviewAddress?: string | null }[];
  interviewerPersonIds: string[];
}

export interface RecApprovalItem {
  recInterviewNo?: string | null;
  recAffirmNo?: string | null;
  recEmployeeNo?: string | null;
  score?: string | null;
  remark?: string | null;
}

export interface RecApiResponse {
  success: boolean;
  messageKey?: string;
  message?: string;
  errors?: string[];
  recEmployeeNo?: string;
  filePath?: string;
  fileName?: string;
  count?: number;
  updated?: number;
  unmatched?: string[];
}

@Injectable({ providedIn: 'root' })
export class RecruitService {
  private readonly http = inject(HttpClient);

  // ── addRecPageHub ──
  getRecPageList(filter: RecSearchFilter): Promise<RecEmployeeRow[]> {
    return firstValueFrom(this.http.get<RecEmployeeRow[]>(REC_PAGE_LIST_URL, { params: toParams(filter) }));
  }

  getRecPageInfo(recEmployeeNo: string): Promise<RecEmployeeRow> {
    return firstValueFrom(this.http.get<RecEmployeeRow>(REC_PAGE_DETAIL_URL, { params: { recEmployeeNo } }));
  }

  saveRecPage(item: RecEmployeeSaveItem): Promise<RecApiResponse> {
    return firstValueFrom(this.http.post<RecApiResponse>(REC_PAGE_SAVE_URL, item));
  }

  deleteRecPage(recEmployeeNo: string): Promise<RecApiResponse> {
    return firstValueFrom(
      this.http.post<RecApiResponse>(REC_PAGE_DELETE_URL, null, { params: { recEmployeeNo } }),
    );
  }

  uploadCvFile(file: File): Promise<RecApiResponse> {
    const form = new FormData();
    form.append('file', file);
    return firstValueFrom(this.http.post<RecApiResponse>(REC_FILE_UPLOAD_URL, form));
  }

  uploadCvBatch(files: File[]): Promise<RecApiResponse> {
    const form = new FormData();
    files.forEach((f) => form.append('files', f));
    return firstValueFrom(this.http.post<RecApiResponse>(REC_FILE_UPLOAD_BATCH_URL, form));
  }

  importRecPage(file: File): Promise<RecApiResponse> {
    const form = new FormData();
    form.append('file', file);
    return firstValueFrom(this.http.post<RecApiResponse>(REC_IMPORT_URL, form));
  }

  // ── resumeSelection / resumeSearch ──
  getResumeSelectionList(filter: RecSearchFilter): Promise<RecEmployeeRow[]> {
    return firstValueFrom(this.http.get<RecEmployeeRow[]>(RESUME_SELECTION_LIST_URL, { params: toParams(filter) }));
  }

  /** recType: '1' = sắp xếp phỏng vấn, '2' = lưu trữ. */
  updateResumeType(recType: '1' | '2', recEmployeeNos: string[]): Promise<RecApiResponse> {
    return firstValueFrom(
      this.http.post<RecApiResponse>(RESUME_SELECTION_UPDATE_URL, recEmployeeNos, { params: { recType } }),
    );
  }

  getResumeSearchList(filter: RecSearchFilter): Promise<RecEmployeeRow[]> {
    return firstValueFrom(this.http.get<RecEmployeeRow[]>(RESUME_SEARCH_LIST_URL, { params: toParams(filter) }));
  }

  // ── interviewSchedule ──
  getInterviewScheduleList(filter: RecSearchFilter): Promise<RecEmployeeRow[]> {
    return firstValueFrom(this.http.get<RecEmployeeRow[]>(SCHEDULE_LIST_URL, { params: toParams(filter) }));
  }

  searchInterviewer(keyword: string): Promise<RecInterviewer[]> {
    return firstValueFrom(this.http.get<RecInterviewer[]>(SCHEDULE_INTERVIEWER_URL, { params: { keyword } }));
  }

  saveInterviewSchedule(item: RecScheduleSaveItem): Promise<RecApiResponse> {
    return firstValueFrom(this.http.post<RecApiResponse>(SCHEDULE_SAVE_URL, item));
  }

  // ── interviewProcess ──
  getInterviewProcessList(filter: RecSearchFilter): Promise<RecEmployeeRow[]> {
    return firstValueFrom(this.http.get<RecEmployeeRow[]>(PROCESS_LIST_URL, { params: toParams(filter) }));
  }

  getInterviewAffirmList(recInterviewNo: string): Promise<RecInterviewer[]> {
    return firstValueFrom(this.http.get<RecInterviewer[]>(AFFIRM_LIST_URL, { params: { recInterviewNo } }));
  }

  /** affirmFlag: '1' = duyệt, '2' = từ chối. */
  approveInterview(affirmFlag: '1' | '2', items: RecApprovalItem[]): Promise<RecApiResponse> {
    return firstValueFrom(this.http.post<RecApiResponse>(PROCESS_APPROVE_URL, { affirmFlag, items }));
  }

  // ── recHrConfirm ──
  getHrConfirmList(filter: RecSearchFilter): Promise<RecEmployeeRow[]> {
    return firstValueFrom(this.http.get<RecEmployeeRow[]>(HR_CONFIRM_LIST_URL, { params: toParams(filter) }));
  }

  confirmHr(affirmFlag: '1' | '2', items: RecApprovalItem[]): Promise<RecApiResponse> {
    return firstValueFrom(this.http.post<RecApiResponse>(HR_CONFIRM_URL, { affirmFlag, items }));
  }
}

function toParams(filter: RecSearchFilter): HttpParams {
  let params = new HttpParams();
  Object.entries(filter).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== '') {
      params = params.set(k, String(v).trim());
    }
  });
  return params;
}

/** Lọc nhanh phía client trên các cột hiển thị (ô "Lọc nhanh" của DataTables bản cũ). */
export function quickFilterRows<T extends object>(rows: T[], text: string): T[] {
  const q = text.trim().toLowerCase();
  if (!q) return rows;
  return rows.filter((r) =>
    Object.values(r).some((v) => v !== null && v !== undefined && String(v).toLowerCase().includes(q)),
  );
}

/** Rút gọn chuỗi như fn:substring(x, 0, 20)... bản cũ. */
export function shortText(text: string | undefined | null, max = 20): string {
  if (!text) return '';
  return text.length > max ? text.substring(0, max) + '...' : text;
}

/** Lấy thông báo lỗi từ HttpErrorResponse (body Map success/messageKey/message). */
export function errorBody(err: unknown): RecApiResponse | null {
  const body = (err as { error?: unknown })?.error;
  return body && typeof body === 'object' ? (body as RecApiResponse) : null;
}
