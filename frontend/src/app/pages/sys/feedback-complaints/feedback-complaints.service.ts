import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

/**
 * API góp ý / khiếu nại (/sys/notice/viewFeedbackComplaints, /sys/notice/viewFeedbackComplaintsList)
 * - xem SyNoticeController (backend), port từ NoticeManageCtroller dự án cũ.
 */
const ADD_URL = '/sys/notice/api/feedback/add';
const LIST_URL = '/sys/notice/api/feedback/list';
const DETAIL_URL = '/sys/notice/api/feedback/detail';

/** SY_CODE cha của "Loại góp ý/ khiếu nại" (ait:SelectSyCodeByCpnyID parentNo="14014426" bản cũ). */
export const FEEDBACK_TYPE_PARENT_CODE = '14014426';

export interface FeedbackComplaintRow {
  feedbackId: string;
  title?: string;
  feedbackType?: string;
  feedbackTypeName?: string;
  content?: string;
  createDate?: string;
  createdBy?: string;
  createdName?: string;
}

export interface FeedbackComplaintFilter {
  title?: string;
  feedbackType?: string;
  fromDate?: string;
  toDate?: string;
}

export interface FeedbackComplaintSaveItem {
  feedbackType: string;
  title: string;
  content: string;
}

export interface FeedbackComplaintResponse {
  success: boolean;
  messageKey?: string;
  message?: string;
  errors?: string[];
}

@Injectable({ providedIn: 'root' })
export class FeedbackComplaintsService {
  private readonly http = inject(HttpClient);

  add(item: FeedbackComplaintSaveItem): Promise<FeedbackComplaintResponse> {
    return firstValueFrom(this.http.post<FeedbackComplaintResponse>(ADD_URL, item));
  }

  getList(filter: FeedbackComplaintFilter): Promise<FeedbackComplaintRow[]> {
    let params = new HttpParams();
    for (const [k, v] of Object.entries(filter)) {
      if (v != null && v !== '') params = params.set(k, String(v));
    }
    return firstValueFrom(this.http.get<FeedbackComplaintRow[]>(LIST_URL, { params }));
  }

  getDetail(id: string): Promise<FeedbackComplaintRow> {
    return firstValueFrom(this.http.get<FeedbackComplaintRow>(DETAIL_URL, { params: { id } }));
  }
}
