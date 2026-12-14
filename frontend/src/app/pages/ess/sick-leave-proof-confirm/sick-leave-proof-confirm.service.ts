import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { DataTablesResponse, LeaveConfirmRow, toHttpParams } from '../leave-confirm/leave-confirm.service';

export type SickLeaveProofRow = LeaveConfirmRow;

export interface SickLeaveProofFilter {
  searchEmpId?: string;
  fromDate?: string;
  toDate?: string;
  deptNo?: string;
  empTypeCode?: string;
  proofYn?: string;
}

export interface SickLeaveProofConfirmResponse {
  success: boolean;
  messageKey?: string;
  message?: string;
}

const LIST_URL = '/ess/arConfirm/api/sickLeaveProof/list';
const CONFIRM_URL = '/ess/arConfirm/api/sickLeaveProof/confirm';

/**
 * API màn hình Xác nhận nộp giấy tờ nghỉ ốm (/ess/arConfirm/viewSickLeaveProofConfirmList)
 * - xem EssLeaveConfirmController#getSickLeaveProofList / #confirmSickLeaveProof.
 */
@Injectable({ providedIn: 'root' })
export class SickLeaveProofConfirmService {
  private readonly http = inject(HttpClient);

  getPageList(filter: SickLeaveProofFilter, draw: number, start: number, length: number): Promise<DataTablesResponse<SickLeaveProofRow>> {
    return firstValueFrom(
      this.http.get<DataTablesResponse<SickLeaveProofRow>>(LIST_URL, {
        params: toHttpParams({ ...filter, draw: String(draw), start: String(start), length: String(length) }),
      }),
    );
  }

  confirm(applyNos: string[], flag = '1'): Promise<SickLeaveProofConfirmResponse> {
    return firstValueFrom(this.http.post<SickLeaveProofConfirmResponse>(CONFIRM_URL, { applyNos, flag }));
  }
}
