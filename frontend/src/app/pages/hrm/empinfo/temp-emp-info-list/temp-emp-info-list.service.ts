import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

/** Dòng bảng - cột theo select "viewSpecialMatter" (hrm/sqlEmpInfo.xml) dự án cũ. */
export interface TempEmpInfoRow {
  specialNo: string;
  personId?: string;
  empId?: string;
  localName?: string;
  deptName?: string;
  postGradeName?: string;
  inforDisCode?: string;
  inforDisCodeName?: string;
  startDate?: string;
  endDate?: string;
  specialContent?: string;
  createdBy?: string;
  createDate?: string;
  updatedBy?: string;
  updateDate?: string;
}

export interface TempEmpInfoFilter {
  keyword?: string;
  deptNo?: string;
  inforDisCode?: string;
  /** DD/MM/YYYY */
  startDate?: string;
  /** DD/MM/YYYY */
  endDate?: string;
}

export interface TempEmpInfoSaveItem {
  /** Rỗng = thêm mới. */
  specialNo?: string;
  personId: string;
  inforDisCode: string;
  /** DD/MM/YYYY */
  startDate?: string;
  /** DD/MM/YYYY */
  endDate?: string;
  specialContent?: string;
}

export interface TempEmpInfoResponse {
  success: boolean;
  messageKey?: string;
  message?: string;
  specialNo?: string;
  count?: number;
}

export interface TempEmpInfoDetailResponse extends TempEmpInfoResponse {
  data?: TempEmpInfoRow;
}

/** SY_CODE cha của "Phân loại" (ait:SelectSyCodeByCpnyID parentNo="14014361" bản cũ). */
export const TEI_INFOR_DIS_PARENT_CODE = '14014361';

const LIST_URL = '/hrm/empinfo/api/tempEmpInfo/list';
const DETAIL_URL = '/hrm/empinfo/api/tempEmpInfo/detail';
const SAVE_URL = '/hrm/empinfo/api/tempEmpInfo/save';
const DELETE_URL = '/hrm/empinfo/api/tempEmpInfo/delete';
const UPLOAD_URL = '/hrm/empinfo/api/tempEmpInfo/uploadFile';

/**
 * Sự việc đặc biệt (/hrm/empinfo/viewTempEmpInfoList) - API của HrTempEmpInfoController
 * (port EmpInfoCtroller#viewTempEmpInfoList/#addTempEmpInfo/#updateTempEmpInfoSpecial/#deleteSpecialMatter).
 */
@Injectable({ providedIn: 'root' })
export class TempEmpInfoListService {
  private readonly http = inject(HttpClient);

  getList(filter: TempEmpInfoFilter): Promise<TempEmpInfoRow[]> {
    const params: Record<string, string> = {};
    Object.entries(filter).forEach(([k, v]) => {
      if (v) params[k] = v;
    });
    return firstValueFrom(this.http.get<TempEmpInfoRow[]>(LIST_URL, { params }));
  }

  getDetail(specialNo: string): Promise<TempEmpInfoDetailResponse> {
    return firstValueFrom(this.http.get<TempEmpInfoDetailResponse>(DETAIL_URL, { params: { specialNo } }));
  }

  save(item: TempEmpInfoSaveItem): Promise<TempEmpInfoResponse> {
    return firstValueFrom(this.http.post<TempEmpInfoResponse>(SAVE_URL, item));
  }

  delete(specialNos: string[]): Promise<TempEmpInfoResponse> {
    return firstValueFrom(this.http.post<TempEmpInfoResponse>(DELETE_URL, { specialNos }));
  }

  uploadFile(specialNo: string, file: File): Promise<TempEmpInfoResponse> {
    const form = new FormData();
    form.append('specialNo', specialNo);
    form.append('file', file);
    return firstValueFrom(this.http.post<TempEmpInfoResponse>(UPLOAD_URL, form));
  }
}
