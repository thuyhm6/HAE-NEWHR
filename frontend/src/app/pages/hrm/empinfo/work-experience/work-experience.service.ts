import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

/** Bản ghi HR_WORK_EXPERIENCE (model HrWorkExperience). Ngày START_DATE/END_DATE dạng DD/MM/YYYY. */
export interface WorkExperienceRow {
  workExpNo?: number;
  personId?: string;
  cpnyName?: string;
  deptName?: string;
  position?: string;
  duty?: string;
  payYear?: string;
  resignReason?: string;
  startDate?: string;
  endDate?: string;
  remark?: string;
  empId?: string;
  localName?: string;
  // Các cột không có trên form - giữ nguyên giá trị khi sửa (update ghi đè toàn bộ cột).
  witness?: string;
  cellphone?: string;
  ageLimit?: number;
  workAddress?: string;
  seniorityResponse?: string;
  cpnyEnglishName?: string;
  proCpnyPhone?: string;
  overseas?: string;
  nationality?: string;
  startMonth?: string;
  endMonth?: string;
  orderNo?: number;
}

export type WorkExperienceSavePayload = Omit<WorkExperienceRow, 'empId' | 'localName'> & {
  personId: string;
  cpnyName: string;
};

interface ActionResponse {
  message?: string;
  error?: string;
}

const BASE_URL = '/hrm/empinfo/api/work-experience';

/** API /hrm/empinfo/api/work-experience (HrEmpinfoController - viewWorkInformation). */
@Injectable({ providedIn: 'root' })
export class WorkExperienceService {
  private readonly http = inject(HttpClient);

  search(empId: string, localName: string, companyName: string): Promise<WorkExperienceRow[]> {
    return firstValueFrom(this.http.get<WorkExperienceRow[]>(BASE_URL, { params: { empId, localName, companyName } }));
  }

  getById(workExpNo: number): Promise<WorkExperienceRow> {
    return firstValueFrom(this.http.get<WorkExperienceRow>(`${BASE_URL}/${workExpNo}`));
  }

  save(payload: WorkExperienceSavePayload): Promise<ActionResponse> {
    return firstValueFrom(this.http.post<ActionResponse>(`${BASE_URL}/save`, payload));
  }

  delete(workExpNo: number): Promise<ActionResponse> {
    return firstValueFrom(this.http.delete<ActionResponse>(`${BASE_URL}/delete/${workExpNo}`));
  }
}
