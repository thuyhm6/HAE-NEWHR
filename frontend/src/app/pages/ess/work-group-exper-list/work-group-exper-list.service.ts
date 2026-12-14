import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export interface WorkGroupRow {
  /** Số thứ tự theo thứ tự trả về (CREATE_DATE DESC) - cột NO của JSP cũ. */
  seq?: number;
  startDate?: string;
  shiftNo?: string;
  shiftName?: string;
  remark?: string;
}

export interface SyCodeOption {
  codeNo: string;
  codeName?: string;
  description?: string;
}

const MY_LIST_URL = '/ess/workgroup/api/workGroup/myList';
const CODE_LIST_URL = '/sys/api/getCode/list';
/** SY_CODE cha của danh sách ca/nhóm ca - giống ait:SelectSyCodeByCpnyID parentNo="400223" ở JSP cũ. */
const SHIFT_PARENT_CODE = '400223';

/**
 * Lịch sử thay đổi nhóm ca của chính user đăng nhập (personId lấy từ session ở backend).
 * Port từ WorkGroupExpericeCtroller#viewOvertimeInfoList + viewWorkGroupExperList.jsp dự án cũ.
 */
@Injectable({ providedIn: 'root' })
export class WorkGroupExperListService {
  private readonly http = inject(HttpClient);

  /** Ngày gửi dạng yyyy-MM-dd. */
  getMyList(shiftNo?: string, fromDate?: string, toDate?: string): Promise<WorkGroupRow[]> {
    return firstValueFrom(this.http.get<WorkGroupRow[]>(MY_LIST_URL, { params: this.toHttpParams({ shiftNo, fromDate, toDate }) }));
  }

  getShiftOptions(): Promise<SyCodeOption[]> {
    return firstValueFrom(this.http.get<SyCodeOption[]>(CODE_LIST_URL, { params: { parentCodeNo: SHIFT_PARENT_CODE } }));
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
