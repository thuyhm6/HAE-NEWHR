import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { WriteResponse } from '../org-change-process.service';

export interface DeptManagerCheckRow {
  deptNo: string;
  parentDeptNo?: string | null;
  deptName?: string | null;
  /** PERSON_ID trưởng bộ phận; null = Vacancy. */
  managerEmpId?: string | null;
  localName?: string | null;
  empId?: string | null;
  postGradeName?: string | null;
  positionNoName?: string | null;
  statusCodeName?: string | null;
  isPartTime?: string | null;
  updatedBy?: string | null;
  updateDate?: string | null;
  treeLevel?: number | null;
}

export interface DeptManagerFilter {
  resumeNo?: string | null;
  deptNo?: string | null;
  keyword?: string | null;
  /** D = trùng trưởng bộ phận, N = chưa bổ nhiệm, F = chỉ kiêm nhiệm. */
  errorType?: string | null;
}

export interface DeptManagerSaveItem {
  deptNo: string;
  managerPersonId?: string | null;
  isPartTime: string;
}

const LIST_URL = '/org/orgManage/api/changeProcess/deptManager/list';
const SAVE_URL = '/org/orgManage/api/changeProcess/deptManager/save';

/**
 * Kiểm tra trưởng bộ phận (viewDeptManagerCheck) - port viewDeptManagerCheck.jsp dự án cũ, gọi
 * OrgChangeProcessController (lọc phòng ban / từ khóa / loại lỗi, lưu hàng loạt). Thay cho API cũ
 * /org/api/compose/manager-check + updateManager (chỉ lọc theo phiên bản, sửa từng dòng - khác bản gốc).
 */
@Injectable({ providedIn: 'root' })
export class OrgDeptManagerCheckService {
  private readonly http = inject(HttpClient);

  getList(filter: DeptManagerFilter): Promise<DeptManagerCheckRow[]> {
    const params: Record<string, string> = {};
    Object.entries(filter).forEach(([k, v]) => {
      if (v !== null && v !== undefined && String(v).trim() !== '') params[k] = String(v).trim();
    });
    return firstValueFrom(this.http.get<DeptManagerCheckRow[]>(LIST_URL, { params }));
  }

  save(resumeNo: string, items: DeptManagerSaveItem[]): Promise<WriteResponse> {
    return firstValueFrom(this.http.post<WriteResponse>(SAVE_URL, { resumeNo, items }));
  }
}
