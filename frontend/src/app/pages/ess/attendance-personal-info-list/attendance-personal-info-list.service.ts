import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export interface AttendancePersonalRow {
  empId?: string;
  localName?: string;
  deptName?: string;
  itemName?: string;
  /** DD/MM/YYYY */
  arDateStr?: string;
  shiftName?: string;
  shiftTime?: string;
  /** DD/MM/YYYY HH24:MI */
  indoorTime?: string;
  outdoorTime?: string;
  /** QUANTITY */
  workHour?: string;
  /** DAY | HOUR | MINUTES | TIME */
  unit?: string;
  nightWorkHours?: string;
  lockYn?: string;
}

export interface AttendancePersonalFilter {
  startDate?: string;
  endDate?: string;
  itemNoSearch?: string;
}

export interface AttendanceItemOption {
  itemNo: string;
  itemName?: string;
}

const LIST_URL = '/ess/infoApplyAttendance/api/attendancePersonal/list';
const ITEMS_URL = '/ess/infoApplyAttendance/api/attendancePersonal/items';

/** NV tự tra cứu chấm công cá nhân - port viewAttendancePersonalInfoList.jsp (Hanwha_HAE). */
@Injectable({ providedIn: 'root' })
export class AttendancePersonalInfoListService {
  private readonly http = inject(HttpClient);

  getList(filter: AttendancePersonalFilter): Promise<AttendancePersonalRow[]> {
    const params: Record<string, string> = {};
    Object.entries(filter).forEach(([k, v]) => {
      if (v) params[k] = v;
    });
    return firstValueFrom(this.http.get<AttendancePersonalRow[]>(LIST_URL, { params }));
  }

  getItemOptions(): Promise<AttendanceItemOption[]> {
    return firstValueFrom(this.http.get<AttendanceItemOption[]>(ITEMS_URL));
  }
}
