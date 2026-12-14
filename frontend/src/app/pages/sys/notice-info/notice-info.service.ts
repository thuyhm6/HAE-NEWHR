import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

/**
 * API trang Thông báo (/sys/notice/viewNoticeInfo) - xem SyNoticeController (backend),
 * port từ NoticeManageCtroller dự án cũ.
 */
const LIST_URL = '/sys/notice/api/notice/list';
const DETAIL_URL = '/sys/notice/api/notice/detail';
const SAVE_URL = '/sys/notice/api/notice/save';
const DELETE_URL = '/sys/notice/api/notice/delete';
const FILE_UPLOAD_URL = '/sys/notice/api/notice/files/upload';
const FILE_DELETE_URL = '/sys/notice/api/notice/files/delete';
const VIDEO_VIEW_URL = '/sys/notice/api/notice/videoView';
/** Tải / xem file ESS_FILE (FILE_URL dạng tên UUID trong thư mục upload) - EssEmpInfoController#downloadFile. */
export const NTI_FILE_DOWNLOAD_URL = '/ess/empinfo/api/files/download/';

export interface NoticeFile {
  fileNo: string;
  fileUrl?: string;
  fileName?: string;
}

export interface NoticeRow {
  id: string;
  title?: string;
  content?: string;
  contentShort?: string;
  orderNo?: string;
  fromDate?: string;
  toDate?: string;
  cpnyId?: string;
  legalPerson?: string;
  colorFlag?: string;
  activity?: string;
  fileList?: NoticeFile[];
}

export interface NoticeFilter {
  title?: string;
  content?: string;
  fromDate?: string;
  toDate?: string;
  menuNo?: string;
}

export interface NoticeSaveItem {
  id?: string;
  title: string;
  content: string;
  fromDate: string;
  toDate: string;
  orderNo: string;
}

export interface NoticeResponse {
  success: boolean;
  messageKey?: string;
  message?: string;
  errors?: string[];
  id?: string;
}

@Injectable({ providedIn: 'root' })
export class NoticeInfoService {
  private readonly http = inject(HttpClient);

  getList(filter: NoticeFilter): Promise<NoticeRow[]> {
    let params = new HttpParams();
    for (const [k, v] of Object.entries(filter)) {
      if (v != null && v !== '') params = params.set(k, String(v));
    }
    return firstValueFrom(this.http.get<NoticeRow[]>(LIST_URL, { params }));
  }

  getDetail(id: string): Promise<NoticeRow> {
    return firstValueFrom(this.http.get<NoticeRow>(DETAIL_URL, { params: { id } }));
  }

  save(item: NoticeSaveItem): Promise<NoticeResponse> {
    return firstValueFrom(this.http.post<NoticeResponse>(SAVE_URL, item));
  }

  delete(ids: string[]): Promise<NoticeResponse> {
    return firstValueFrom(this.http.post<NoticeResponse>(DELETE_URL, ids));
  }

  uploadFile(id: string, file: File): Promise<NoticeResponse> {
    const form = new FormData();
    form.append('id', id);
    form.append('file', file);
    return firstValueFrom(this.http.post<NoticeResponse>(FILE_UPLOAD_URL, form));
  }

  deleteFiles(fileNos: string[]): Promise<NoticeResponse> {
    return firstValueFrom(this.http.post<NoticeResponse>(FILE_DELETE_URL, fileNos));
  }

  addVideoView(): Promise<NoticeResponse> {
    return firstValueFrom(this.http.post<NoticeResponse>(VIDEO_VIEW_URL, {}));
  }
}
