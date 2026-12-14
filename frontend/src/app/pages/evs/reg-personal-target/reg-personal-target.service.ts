import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export interface EvsResumeOption {
  seq?: string;
  resumeName?: string;
}

export interface EvsPersonalTargetInfo {
  seq?: string;
  evsYear?: string;
  resumeSeq?: string;
  localName?: string;
  postGradeName?: string;
  deptname?: string;
  dateStarted?: string;
  activity?: string;
  evsStartDate?: string;
  evsEndDate?: string;
  localName1?: string;
  localName2?: string;
  affirmComment1?: string;
  affirmComment2?: string;
}

export interface EvsItemSst {
  seq?: string;
  resumeSeq?: string;
  evsObjectSeq?: string;
  itemName?: string;
  itemContent?: string;
  itemType?: string;
  itemScore?: string;
  flag?: string;
}

interface ActionResponse {
  success?: boolean;
  message?: string;
  messageKey?: string;
}

export interface PersonalTargetSaveRequest {
  resumeSeq: string;
  evsObjectSeq: string;
  /** 0 = Lưu tạm thời, 1 = Thực hiện. */
  flag: '0' | '1';
  items: EvsItemSst[];
}

const BASE_URL = '/evs/manage/api/personalTarget';
const RESUME_LIST_URL = '/evs/manage/api/resume/evsResumeList';
const REG_EVS_LEVEL = '14015066';

/**
 * Đăng ký mục tiêu cá nhân (viewRegPersonalTarget) - port viewRegPersonalTarget.jsp bản cũ:
 * 2 bảng nhập trực tiếp (Mục tiêu chiến lược / Mục tiêu vận hành), thêm/xóa dòng phía client,
 * nút "Lưu tạm thời" (FLAG=0) và "Thực hiện" (FLAG=1) gửi toàn bộ dòng một lần qua saveAll.
 * Ô "Mục tiêu" dùng textarea (bản cũ dùng xheditor; dự án mới chưa tích hợp rich-text editor).
 */
@Injectable({ providedIn: 'root' })
export class RegPersonalTargetService {
  private readonly http = inject(HttpClient);

  getResumeOptions(evsType: string): Promise<EvsResumeOption[]> {
    return firstValueFrom(this.http.get<EvsResumeOption[]>(RESUME_LIST_URL, { params: { evsType, evsLevel: REG_EVS_LEVEL } }));
  }

  getObjectInfo(resumeSeq: string, evsType: string): Promise<EvsPersonalTargetInfo> {
    return firstValueFrom(this.http.get<EvsPersonalTargetInfo>(`${BASE_URL}/objectInfo`, { params: { resumeSeq, evsType } }));
  }

  getItemList(evsObjectSeq: string): Promise<EvsItemSst[]> {
    return firstValueFrom(this.http.get<EvsItemSst[]>(`${BASE_URL}/itemList`, { params: { evsObjectSeq } }));
  }

  saveItem(payload: EvsItemSst): Promise<ActionResponse> {
    return firstValueFrom(this.http.post<ActionResponse>(`${BASE_URL}/saveItem`, payload));
  }

  execute(evsObjectSeq: string): Promise<ActionResponse> {
    return firstValueFrom(this.http.post<ActionResponse>(`${BASE_URL}/saveItem`, { evsObjectSeq, flag: '1' }));
  }

  /** Lưu toàn bộ mục tiêu trên màn hình (addRegPersonalTarget bản cũ). */
  saveAll(req: PersonalTargetSaveRequest): Promise<ActionResponse> {
    return firstValueFrom(this.http.post<ActionResponse>(`${BASE_URL}/saveAll`, req));
  }

  deleteItem(seq: string): Promise<ActionResponse> {
    return firstValueFrom(this.http.post<ActionResponse>(`${BASE_URL}/deleteItem`, { seq }));
  }
}
