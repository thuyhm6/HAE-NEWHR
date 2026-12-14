import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export interface PersonShiftRow {
  /** Số thứ tự theo ngày - cột NO của JSP cũ. */
  seq?: number;
  ddateStr?: string;
  overTypeIdName?: string;
  shiftName?: string;
  dateType?: string;
  dateName?: string;
  shiftStartTime?: string;
  shiftEndTime?: string;
}

const MY_LIST_URL = '/ess/workgroup/api/personShift/myList';

/**
 * Lịch ca làm của chính user đăng nhập (personId lấy từ session ở backend).
 * Port từ WorkGroupExpericeCtroller#viewPersonShiftList + viewPersonShiftList.jsp dự án cũ.
 */
@Injectable({ providedIn: 'root' })
export class PersonShiftListService {
  private readonly http = inject(HttpClient);

  /** Ngày gửi dạng yyyy-MM-dd; bỏ trống cả 2 thì backend mặc định tháng hiện tại. */
  getMyList(startDate?: string, endDate?: string): Promise<PersonShiftRow[]> {
    return firstValueFrom(this.http.get<PersonShiftRow[]>(MY_LIST_URL, { params: this.toHttpParams({ startDate, endDate }) }));
  }

  private toHttpParams(filter: Record<string, string | undefined>): Record<string, string> {
    const params: Record<string, string> = {};
    Object.keys(filter).forEach((key) => {
      const value = filter[key];
      if (value !== undefined && value !== null && value !== '') {
        params[key] = value;
      }
    });
    return params;
  }
}
