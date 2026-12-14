import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { toHttpParams } from '../../pages/ess/leave-confirm/leave-confirm.service';

const EMPLOYEE_URL = '/ar/attendanceMintenance/api/empShift/employees';

/** Nhân viên trong popup chọn người - xem ArShiftEmpDto. */
export interface ShiftEmpRow {
  personId: string;
  empId: string;
  localName: string;
  deptName?: string;
  positionName?: string;
  statusName?: string;
}

export interface ShiftEmpFilter {
  keyword?: string;
  deptNo?: string;
  includeLeft?: string;
  /** dd/MM/yyyy */
  leftFromDate?: string;
  /** dd/MM/yyyy */
  leftEndDate?: string;
}

@Injectable({ providedIn: 'root' })
export class ShiftEmpPickerService {
  private readonly http = inject(HttpClient);

  getEmployees(filter: ShiftEmpFilter): Promise<ShiftEmpRow[]> {
    return firstValueFrom(this.http.get<ShiftEmpRow[]>(EMPLOYEE_URL, { params: toHttpParams({ ...filter }) }));
  }
}
