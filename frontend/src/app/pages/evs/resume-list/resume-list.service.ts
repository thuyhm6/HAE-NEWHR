import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export interface EvsResume {
  updatedBy?: string;
  updateDate?: string;
  seq?: string;
  evsType?: string;
  resumeName?: string;
  remark?: string;
  evsCycle?: string;
  evsCycleName?: string;
  evsYear?: string;
  evsMonth?: string;
  evsMonthName?: string;
  standardDate?: string;
  evsStartDate?: string;
  evsEndDate?: string;
  activity?: string;
  activityName?: string;
  evsLevel?: string;
  evsLevelName?: string;
  copyObject?: string;
  copyObjectName?: string;
}

/** File đính kèm đợt đánh giá (ESS_FILE, APPLY_TYPE = EVS_RESUME). */
export interface EvsResumeFile {
  fileNo: string;
  fileName?: string;
}

export interface ResumeActionResponse {
  success?: boolean;
  seq?: string;
  messageKey?: string;
  message?: string;
}

export interface SyCodeOption {
  codeNo: string;
  codeName?: string;
  nameVi?: string;
}

const BASE_URL = '/evs/manage/api/resume';

/** Tải file đính kèm - API dùng chung theo FILE_NO của ESS_FILE. */
export const RESUME_FILE_DOWNLOAD_URL = '/ess/empinfo/api/files/download/';

/**
 * Danh sách đánh giá (viewResumeList + viewAddResumeInfo.jsp bản cũ) - trang "master" của module
 * evs/manage: các trang khác tham chiếu resumeSeq tạo ra từ đây. `evsType` truyền qua query param
 * (?evsType=performance/ability). Bố cục 2 khung như cũ: danh sách bên trái, form chi tiết + file
 * đính kèm bên phải.
 */
@Injectable({ providedIn: 'root' })
export class ResumeListService {
  private readonly http = inject(HttpClient);

  getList(evsType: string, yearSearch?: string, cycleSearch?: string): Promise<EvsResume[]> {
    return firstValueFrom(
      this.http.get<EvsResume[]>(`${BASE_URL}/list`, { params: { evsType, yearSearch: yearSearch ?? '', cycleSearch: cycleSearch ?? '' } }),
    );
  }

  getOne(seq: string, evsType: string): Promise<EvsResume> {
    return firstValueFrom(this.http.get<EvsResume>(`${BASE_URL}/${encodeURIComponent(seq)}`, { params: { evsType } }));
  }

  getCopyOptions(evsType: string): Promise<EvsResume[]> {
    return firstValueFrom(this.http.get<EvsResume[]>(`${BASE_URL}/evsResumeList`, { params: { evsType } }));
  }

  save(payload: EvsResume): Promise<ResumeActionResponse> {
    return firstValueFrom(this.http.post<ResumeActionResponse>(`${BASE_URL}/save`, payload));
  }

  delete(seq: string, evsType: string): Promise<ResumeActionResponse> {
    return firstValueFrom(this.http.post<ResumeActionResponse>(`${BASE_URL}/delete`, { seq, evsType }));
  }

  // ── File đính kèm ──
  getFiles(seq: string): Promise<EvsResumeFile[]> {
    return firstValueFrom(this.http.get<EvsResumeFile[]>(`${BASE_URL}/files`, { params: { seq } }));
  }

  uploadFile(seq: string, file: File): Promise<ResumeActionResponse> {
    const form = new FormData();
    form.append('seq', seq);
    form.append('file', file);
    return firstValueFrom(this.http.post<ResumeActionResponse>(`${BASE_URL}/files/upload`, form));
  }

  deleteFiles(seq: string, fileNos: string[]): Promise<ResumeActionResponse> {
    return firstValueFrom(this.http.post<ResumeActionResponse>(`${BASE_URL}/files/delete`, { seq, fileNos }));
  }

  getCodeList(parentCodeNo: string): Promise<SyCodeOption[]> {
    if (!parentCodeNo) return Promise.resolve([]);
    return firstValueFrom(this.http.get<SyCodeOption[]>('/sys/api/getCode/list', { params: { parentCodeNo } }));
  }
}
