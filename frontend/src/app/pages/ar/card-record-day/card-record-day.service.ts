import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { DataTablesResponse } from '../card-record-for-self/card-record-for-self.service';

export interface CardRecordDayRow {
  empId?: string;
  localName?: string;
  deptName?: string;
  postGradeNoName?: string;
  arDateStr?: string;
  inDay?: string;
  inTime?: string;
  outDay?: string;
  outTime?: string;
  leaveContent?: string;
  remax?: string;
  groupName?: string;
  shiftName?: string;
  shiftTime?: string;
  changeShiftPerson?: string;
}

export interface CardRecordDayFilter {
  keyword?: string;
  deptNo?: string;
  postGradeNo?: string;
  fromDate?: string;
  toDate?: string;
  groupNo?: string;
  shiftNoFilter?: string;
  cardFlag?: string;
}

export interface ShiftOption {
  shiftNo?: string;
  nameVi?: string;
}

const LIST_URL = '/ar/attendanceMintenance/api/cardRecordDay/list';
const EXPORT_LIST_URL = '/ar/attendanceMintenance/api/cardRecordDay/exportList';
const SHIFT_URL = '/ar/attendanceSettings/api/shift';

/** SY_CODE cha của Group (nhóm ca - JSP cũ parentNo="400223"). */
export const GROUP_PARENT_CODE = '400223';

/** API Tra cứu quẹt thẻ theo ngày (/ar/attendanceMintenance/viewArCardRecordDay) - xem ArAttendanceSearchController. */
@Injectable({ providedIn: 'root' })
export class CardRecordDayService {
  private readonly http = inject(HttpClient);

  getPageList(filter: CardRecordDayFilter, draw: number, start: number, length: number): Promise<DataTablesResponse<CardRecordDayRow>> {
    return firstValueFrom(
      this.http.get<DataTablesResponse<CardRecordDayRow>>(LIST_URL, {
        params: toParams({ ...filter, draw: String(draw), start: String(start), length: String(length) }),
      }),
    );
  }

  getExportList(filter: CardRecordDayFilter): Promise<CardRecordDayRow[]> {
    return firstValueFrom(this.http.get<CardRecordDayRow[]>(EXPORT_LIST_URL, { params: toParams({ ...filter }) }));
  }

  getShiftOptions(): Promise<ShiftOption[]> {
    return firstValueFrom(this.http.get<ShiftOption[]>(SHIFT_URL));
  }
}

function toParams(filter: Record<string, string | undefined>): Record<string, string> {
  const params: Record<string, string> = {};
  Object.entries(filter).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') params[k] = v;
  });
  return params;
}
