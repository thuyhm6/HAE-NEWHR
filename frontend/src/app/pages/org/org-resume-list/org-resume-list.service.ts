import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { WriteResponse } from '../org-change-process.service';

/** Dòng danh sách yêu cầu thay đổi tổ chức - port select "viewResumeList" (sqlOrgManage.xml). */
export interface OrgResumeRow {
  seq: string;
  no: string;
  changeDate?: string | null;
  resumeName?: string | null;
  isCurrentOrg?: string | null;
  changeReason?: string | null;
  createDate?: string | null;
  localName?: string | null;
  updateDate?: string | null;
  updatedBy?: string | null;
  activity?: string | null;
  activityName?: string | null;
  updatedIp?: string | null;
  fromNo?: string | null;
  remark?: string | null;
  experienceType?: string | null;
  experienceTypeName?: string | null;
}

export interface OrgResumeSaveItem {
  seq?: string | null;
  no: string;
  changeDate: string;
  experienceType: string;
  resumeName?: string | null;
  changeReason?: string | null;
  remark?: string | null;
  activity?: string | null;
}

export interface OrgResumeSaveResponse extends WriteResponse {
  seq?: string | null;
}

export interface OrgResumeFile {
  fileNo: string;
  fileName: string;
}

/** APPLY_TYPE file đính kèm giữ nguyên bản cũ (uploadAttDialog_new(..., 'RESUME', ...)). */
export const RESUME_FILE_TYPE = 'RESUME';

const BASE = '/org/orgManage/api/changeProcess/resume';
const LIST_URL = `${BASE}/list`;
const NEW_DEFAULTS_URL = `${BASE}/newDefaults`;
const SAVE_URL = `${BASE}/save`;
const DELETE_URL = `${BASE}/delete`;
/** Dùng lại API file đính kèm chung (EduCommonController - ESS_FILE) và API download của ESS. */
const FILE_LIST_URL = '/edu/api/files/list';
const FILE_UPLOAD_URL = '/edu/api/files/upload';
const FILE_DELETE_URL = '/edu/api/files/delete';
const FILE_DOWNLOAD_URL = '/ess/empinfo/api/files/download/';

/**
 * Danh sách yêu cầu thay đổi tổ chức (/org/orgManage/viewResumeList) - gọi OrgChangeProcessController
 * (resume/list|newDefaults|save|delete), port từ viewResumeList.jsp + viewAddResumeInfo.jsp dự án cũ.
 */
@Injectable({ providedIn: 'root' })
export class OrgResumeListService {
  private readonly http = inject(HttpClient);

  getList(): Promise<OrgResumeRow[]> {
    return firstValueFrom(this.http.get<OrgResumeRow[]>(LIST_URL));
  }

  getNewDefaults(): Promise<{ no: string; changeDate: string }> {
    return firstValueFrom(this.http.get<{ no: string; changeDate: string }>(NEW_DEFAULTS_URL));
  }

  save(item: OrgResumeSaveItem): Promise<OrgResumeSaveResponse> {
    return firstValueFrom(this.http.post<OrgResumeSaveResponse>(SAVE_URL, item));
  }

  delete(seq: string): Promise<WriteResponse> {
    return firstValueFrom(this.http.post<WriteResponse>(DELETE_URL, null, { params: { seq } }));
  }

  getFiles(seq: string): Promise<OrgResumeFile[]> {
    return firstValueFrom(
      this.http.get<OrgResumeFile[]>(FILE_LIST_URL, { params: { applyType: RESUME_FILE_TYPE, applyNo: seq } }),
    );
  }

  uploadFiles(seq: string, files: File[]): Promise<WriteResponse> {
    const form = new FormData();
    files.forEach((f) => form.append('files', f, f.name));
    return firstValueFrom(
      this.http.post<WriteResponse>(FILE_UPLOAD_URL, form, { params: { applyType: RESUME_FILE_TYPE, applyNo: seq } }),
    );
  }

  deleteFile(fileNo: string): Promise<WriteResponse> {
    return firstValueFrom(this.http.post<WriteResponse>(FILE_DELETE_URL, null, { params: { fileNo } }));
  }

  fileDownloadUrl(fileNo: string): string {
    return FILE_DOWNLOAD_URL + encodeURIComponent(fileNo);
  }
}
