import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

/** Loại tính: giữ nguyên giá trị dự án cũ gửi cho AR_DETAIL_CAL_P. */
export type DetailCalType = 'dept' | 'emp' | 'supervisor';

export interface DetailCalculatePayload {
  caltype: DetailCalType;
  fromDate: string;
  toDate: string;
  deptId?: string;
  sonDeptFlag?: 'YES' | 'NO';
  personId?: string;
  supervisorId?: string;
}

export interface DetailCalculateResponse {
  success: boolean;
  /** Chuỗi kết quả thủ tục trả về (tham số INOUT) - dự án cũ hiển thị nguyên văn. */
  result?: string;
  messageKey?: string;
  message?: string;
}

export interface SupervisorOption {
  supervisorId: string;
  empId?: string;
  localName?: string;
  deptName?: string;
  selfFlag?: string;
}

const RUN_URL = '/ar/attendanceMintenance/api/detailCalculate/run';
const SUPERVISOR_URL = '/ar/attendanceMintenance/api/detailCalculate/supervisors';

/** Port từ ar/attendanceMintenance/viewArDetailCalculate.jsp - xem ArDetailCalculateController. */
@Injectable({ providedIn: 'root' })
export class DetailCalculateService {
  private readonly http = inject(HttpClient);

  run(payload: DetailCalculatePayload): Promise<DetailCalculateResponse> {
    return firstValueFrom(this.http.post<DetailCalculateResponse>(RUN_URL, payload));
  }

  getSupervisors(): Promise<SupervisorOption[]> {
    return firstValueFrom(this.http.get<SupervisorOption[]>(SUPERVISOR_URL));
  }
}
