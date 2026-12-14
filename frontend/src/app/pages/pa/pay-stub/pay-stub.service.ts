import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { PayStubSheetData } from '../../../shared/pay-stub-sheet/pay-stub-sheet.model';

export interface PayStubSearchParams {
  payScheduleNo: string;
  deptNos: string;
  empSearch: string;
  lang: string;
}

export interface PayStubActionResponse {
  success?: boolean;
  message?: string;
  error?: string;
}

const LOAD_URL = '/pa/workManagement/api/payStub/load';
const RECALC_URL = '/pa/workManagement/api/payStub/recalc';

/**
 * Phiếu lương (payStub) - port từ pa/workManagement/payStub.jsp dự án cũ
 * (viewPaParamCtroller#payStub). Trang phía quản lý: tìm nhiều nhân viên theo
 * mã/tên, phòng ban, kế hoạch trả lương rồi hiển thị/in phiếu lương từng người.
 * Phiếu lương dựng bởi shared/pay-stub-sheet (dùng chung với màn hình ESS).
 */
@Injectable({ providedIn: 'root' })
export class PayStubService {
  private readonly http = inject(HttpClient);

  load(params: PayStubSearchParams): Promise<PayStubSheetData[]> {
    return firstValueFrom(
      this.http.get<PayStubSheetData[]>(LOAD_URL, {
        params: {
          payScheduleNo: params.payScheduleNo,
          deptNos: params.deptNos,
          empSearch: params.empSearch,
          lang: params.lang,
        },
      }),
    );
  }

  /** Tính lại lương cho các nhân viên khớp bộ lọc (PaWorkManagementController#recalcSalary). */
  recalc(payScheduleNo: string, deptNos: string, empSearch: string): Promise<PayStubActionResponse> {
    return firstValueFrom(this.http.post<PayStubActionResponse>(RECALC_URL, { payScheduleNo, deptNos, empSearch, empOfficeCond: '' }));
  }
}
