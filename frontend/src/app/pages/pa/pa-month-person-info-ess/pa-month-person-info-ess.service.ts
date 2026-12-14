import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { PayStubSheetData } from '../../../shared/pay-stub-sheet/pay-stub-sheet.model';

/** Kỳ lương của nhân viên đang đăng nhập (paOpenFlag = '1' khi đã mở lương). */
export interface PaSelfScheduleOption {
  payScheduleNo?: string;
  salaryDistin?: string;
  payDate?: string;
  paOpenFlag?: string;
}

const SCHEDULE_URL = '/pa/salary/api/monthPersonInfo/paySchedule';
const LOAD_URL = '/pa/salary/api/monthPersonInfo/payStub/load';

/**
 * Phiếu lương cá nhân (/pa/salary/viewPaMonthPersonInfoEssList) - port
 * viewPaMonthPersonInfoEssList.jsp dự án cũ (PaComputeItemCtroller). Nhân viên
 * chỉ xem phiếu lương của chính mình với kỳ lương đã mở.
 */
@Injectable({ providedIn: 'root' })
export class PaMonthPersonInfoEssService {
  private readonly http = inject(HttpClient);

  getScheduleList(lang: string): Promise<PaSelfScheduleOption[]> {
    return firstValueFrom(this.http.get<PaSelfScheduleOption[]>(SCHEDULE_URL, { params: { lang } }));
  }

  loadSelfPayStub(payScheduleNo: string, lang: string): Promise<PayStubSheetData[]> {
    return firstValueFrom(this.http.get<PayStubSheetData[]>(LOAD_URL, { params: { payScheduleNo, lang } }));
  }
}
