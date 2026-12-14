import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { toHttpParams } from '../../ess/leave-confirm/leave-confirm.service';

export interface VacEmpRow {
  vacationNo?: string;
  empId?: string;
  localName?: string;
  deptTeam?: string;
  deptName?: string;
  postGradeName?: string;
  dateStarted?: string;
  totVacCnt?: string;
  lastYearVac?: string;
  addVac?: string;
  useVacCnt?: string;
  useVac?: string;
  affirmUseVac?: string;
  useVac1?: string;
  useVac2?: string;
  useVac3?: string;
  useVac4?: string;
  useVac5?: string;
  useVac6?: string;
  useVac7?: string;
  useVac8?: string;
  useVac9?: string;
  useVac10?: string;
  useVac11?: string;
  useVac12?: string;
  remark?: string;
}

export interface VacEmpFilter {
  keyword?: string;
  /** Phòng ban chọn trên cây */
  deptNo?: string;
  /** '1' = gồm phòng ban con */
  sonFlag?: string;
  vacId?: string;
  empOffice?: string;
  postGradeNo?: string;
}

export interface VacEmpSaveItem {
  vacationNo: string;
  addVac: string;
  remark: string;
}

export interface VacEmpResponse {
  success: boolean;
  messageKey?: string;
  message?: string;
}

/** Trạng thái làm việc (SY_CODE) - seach_EMP_OFFICE của JSP cũ. */
export const EMP_OFFICE_PARENT_CODE = '15118';

const LIST_URL = '/ar/attendanceSettings/api/vacEmp/list';
const SAVE_URL = '/ar/attendanceSettings/api/vacEmp/save';
const CLEAR_URL = '/ar/attendanceSettings/api/vacEmp/clear';

/**
 * Quản lý sử dụng phép năm - port từ JSP viewVacEmpList.jsp (CompanyCalendarCtroller#viewVacEmpList) dự án cũ.
 */
@Injectable({ providedIn: 'root' })
export class VacEmpListService {
  private readonly http = inject(HttpClient);

  getList(filter: VacEmpFilter): Promise<VacEmpRow[]> {
    return firstValueFrom(this.http.get<VacEmpRow[]>(LIST_URL, { params: toHttpParams({ ...filter }) }));
  }

  /** Lưu Phép đặc biệt + Ghi chú các dòng đã sửa (saveEmpVacInfo). */
  save(items: VacEmpSaveItem[]): Promise<VacEmpResponse> {
    return firstValueFrom(this.http.post<VacEmpResponse>(SAVE_URL, { items }));
  }

  /** Thanh toán phép năm trước theo kế hoạch trả lương (executeVacClear). */
  clear(clearYear: string, payScheduleNo: string): Promise<VacEmpResponse> {
    return firstValueFrom(this.http.post<VacEmpResponse>(CLEAR_URL, { clearYear, payScheduleNo }));
  }
}
