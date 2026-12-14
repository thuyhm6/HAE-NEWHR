import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export interface ConfirmTargetRow {
  seq?: string;
  personId?: string;
  empid?: string;
  localName?: string;
  deptname?: string;
  postGradeName?: string;
  objectType?: string;
  objectTypeName?: string;
  activity?: string;
  activityName?: string;
}

export interface DataTablesResponse<T> {
  draw?: number;
  recordsTotal?: number;
  recordsFiltered?: number;
  data?: T[];
}

export interface ConfirmTargetFilter {
  resumeSeq: string;
  evsType: string;
  affirmLevel: string;
  /** seach_EVS_DEPT - mã phòng ban, phân cách dấu phẩy */
  evsDepts: string;
  /** seach_EVS_GROUP - mã nhóm ĐG, phân cách dấu phẩy */
  evsGroups: string;
}

/**
 * Dùng chung cho viewConfirmTarget1 và viewConfirmTarget2 (viewConfirmTarget1.jsp / viewConfirmTarget2.jsp
 * dự án cũ chỉ khác cấp xác nhận, ACTIVITY và LIMIT) - cấu hình qua route data. Popup chi tiết dùng
 * shared/evs-target-info-modal (port viewConfirmTargetInfo.jsp).
 */
@Injectable({ providedIn: 'root' })
export class ConfirmTargetService {
  private readonly http = inject(HttpClient);

  getObjectList(
    apiBase: string,
    filter: ConfirmTargetFilter,
    draw: number,
    start: number,
    length: number,
  ): Promise<DataTablesResponse<ConfirmTargetRow>> {
    return firstValueFrom(
      this.http.get<DataTablesResponse<ConfirmTargetRow>>(`/evs/manage/api/${apiBase}/objectList`, {
        params: { ...filter, draw, start, length },
      }),
    );
  }
}
