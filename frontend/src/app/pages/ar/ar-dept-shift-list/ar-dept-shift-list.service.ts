import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

const EXPORT_URL = '/report/api/arReports/deptShift/export';

/**
 * Bảng chấm công (Excel) theo phòng ban (/report/ar/viewArDeptShiftList) - port từ
 * ArReportCtroller.viewArDeptShiftList (Hanwha_HAE). Backend: ArReportController.
 */
@Injectable({ providedIn: 'root' })
export class ArDeptShiftListService {
  private readonly http = inject(HttpClient);

  /** @param arMonth yyyyMM, @param deptNos "a,b,c" */
  exportExcel(arMonth: string, deptNos: string): Promise<Blob> {
    return firstValueFrom(this.http.get(EXPORT_URL, { params: { arMonth, deptNos }, responseType: 'blob' }));
  }
}
