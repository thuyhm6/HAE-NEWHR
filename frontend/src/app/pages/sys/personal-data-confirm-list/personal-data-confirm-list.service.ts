import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

/**
 * API danh sách xác nhận đồng ý xử lý dữ liệu cá nhân (/sys/notice/viewPersonalDataConfirmList)
 * - xem SyNoticeController (backend), port từ NoticeManageCtroller dự án cũ.
 */
const LIST_URL = '/sys/notice/api/personalDataConfirm/list';
const DETAILS_URL = '/sys/notice/api/personalDataConfirm/details';

export interface PersonalDataConfirmRow {
  personId: string;
  empId?: string;
  localName?: string;
  positionName?: string;
  team?: string;
  part?: string;
  cell?: string;
  /** DD/MM/YYYY HH24:MI */
  confirmDate?: string;
  ip?: string;
}

export interface PersonalDataConfirmFilter {
  key?: string;
  fromDate?: string;
  toDate?: string;
}

@Injectable({ providedIn: 'root' })
export class PersonalDataConfirmListService {
  private readonly http = inject(HttpClient);

  getList(filter: PersonalDataConfirmFilter): Promise<PersonalDataConfirmRow[]> {
    let params = new HttpParams();
    for (const [k, v] of Object.entries(filter)) {
      if (v != null && v !== '') params = params.set(k, String(v));
    }
    return firstValueFrom(this.http.get<PersonalDataConfirmRow[]>(LIST_URL, { params }));
  }

  /** Phiếu xác nhận của 1 hoặc nhiều nhân viên (giữ thứ tự personIds). */
  getDetails(personIds: string[]): Promise<PersonalDataConfirmRow[]> {
    return firstValueFrom(
      this.http.get<PersonalDataConfirmRow[]>(DETAILS_URL, { params: { personIds: personIds.join(',') } }),
    );
  }
}
