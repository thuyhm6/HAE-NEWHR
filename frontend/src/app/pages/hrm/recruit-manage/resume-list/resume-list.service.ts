import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export interface ResumeRow {
  seq?: string;
  registerType?: string;
  registerTypeName?: string;
  /** Ngày hiệu lực DD/MM/YYYY. */
  registerDate?: string;
  /** Ngày đăng ký DD/MM/YYYY (hệ thống tự sinh). */
  registerInfo?: string;
  registerCode?: string;
  /** '0': In Progress, '1': Action Completed. */
  activity?: string;
  activityName?: string;
  remark?: string;
}

export interface ResumeFilter {
  startDate?: string;
  endDate?: string;
  registerType?: string | null;
  activity?: string | null;
}

export interface ResumeSaveItem {
  seq?: string | null;
  registerType?: string | null;
  registerDate: string;
  remark?: string;
}

export interface ResumeActionResponse {
  success?: boolean;
  messageKey?: string;
  message?: string;
  errors?: string[];
}

const LIST_URL = '/hrm/recruitManage/api/resume/list';
const SAVE_URL = '/hrm/recruitManage/api/resume/save';
const DELETE_URL = '/hrm/recruitManage/api/resume/delete';

/**
 * Tổng hợp quyết định (viewResumeList) - port từ RecruitManageCtroller#viewResumeInfoList,
 * #addResumeInfo, #deleteResumeInfo dự án cũ. Xem HrRecruitResumeController.
 */
@Injectable({ providedIn: 'root' })
export class ResumeListService {
  private readonly http = inject(HttpClient);

  getList(filter: ResumeFilter): Promise<ResumeRow[]> {
    return firstValueFrom(this.http.post<ResumeRow[]>(LIST_URL, filter));
  }

  save(item: ResumeSaveItem): Promise<ResumeActionResponse> {
    return firstValueFrom(this.http.post<ResumeActionResponse>(SAVE_URL, item));
  }

  delete(seq: string): Promise<ResumeActionResponse> {
    return firstValueFrom(this.http.post<ResumeActionResponse>(DELETE_URL, null, { params: { seq } }));
  }
}
