import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { NzTreeNodeOptions } from 'ng-zorro-antd/core/tree';
import { firstValueFrom } from 'rxjs';

import { buildDeptTree } from '../../hrm/contract/contract-info.util';
import { ArPersonalListService } from '../../ess/ar-personal-list/ar-personal-list.service';
import { EmpSearchRow } from '../../../shared/emp-search-input/emp-search-input.service';

/** Đợt đánh giá (EVS_RESUME_INFO) - xem EvsResumeMapper#selectEvsResumeList. */
export interface EvsResumeOption {
  seq?: string;
  resumeName?: string;
  evsYear?: string;
  evsCycle?: string;
  /** 4 = đợt đã kết thúc: JSP cũ ẩn các nút Lưu / Tạo mục tiêu / Bắt đầu đánh giá. */
  activity?: string;
}

/** Mã dùng cho bộ lọc (thay tag ait:evsCodeMulti) - xem EvsCodeOptionDto. */
export interface EvsCodeOption {
  code: string;
  name: string;
}

export interface EvsEmployeeOption {
  personId?: string;
  empid?: string;
  localName?: string;
  deptname?: string;
  postGradeName?: string;
}

/** Đổi nhân viên chọn từ app-emp-search-input sang kiểu dùng chung của các trang EVS. */
export function toEvsEmployee(emp: EmpSearchRow): EvsEmployeeOption {
  return {
    personId: emp.personId,
    empid: emp.empId,
    localName: emp.localName,
    deptname: emp.deptName,
    postGradeName: emp.postGradeName,
  };
}

const RESUME_LIST_URL = '/evs/manage/api/resume/evsResumeList';
const PARAM_CODES_URL = '/evs/manage/api/common/paramCodes';
const AFFIRM_DEPTS_URL = '/evs/manage/api/common/affirmDepts';
/** Khóa lưu đợt đánh giá đang chọn - tương đương session RESUME_SEQ_SESSION của EvsManageCtroller#getResumeSeq. */
const RESUME_SEQ_STORAGE_KEY = 'evs.manage.resumeSeq';

/**
 * Dữ liệu dùng chung cho các màn hình /evs/manage/* (danh sách đợt đánh giá, nhớ đợt đang chọn giữa các
 * trang, bộ lọc mã EVS_PARAM, phòng ban theo người đánh giá, cây phòng ban được phân quyền, tìm nhân viên).
 */
@Injectable({ providedIn: 'root' })
export class EvsCommonService {
  private readonly http = inject(HttpClient);
  private readonly deptService = inject(ArPersonalListService);

  getResumeOptions(evsType: string, evsLevel?: string): Promise<EvsResumeOption[]> {
    const params: Record<string, string> = { evsType: evsType || '' };
    if (evsLevel) params['evsLevel'] = evsLevel;
    return firstValueFrom(this.http.get<EvsResumeOption[]>(RESUME_LIST_URL, { params }));
  }

  /**
   * Chọn đợt đánh giá mặc định như getResumeSeq() bản cũ: đợt đã chọn ở trang EVS trước đó (nếu còn
   * trong danh sách), không có thì lấy đợt đầu tiên.
   */
  pickResumeSeq(list: EvsResumeOption[]): string | null {
    const saved = sessionStorage.getItem(RESUME_SEQ_STORAGE_KEY);
    if (saved && list.some((r) => r.seq === saved)) return saved;
    return list[0]?.seq ?? null;
  }

  rememberResumeSeq(seq: string | null | undefined): void {
    if (seq) sessionStorage.setItem(RESUME_SEQ_STORAGE_KEY, seq);
  }

  /** paramType: GROUP (nhóm ĐG), FAMILY (nhóm nghề), LIST (loại bảng ĐG). */
  getParamCodes(resumeSeq: string, paramType: 'GROUP' | 'FAMILY' | 'LIST'): Promise<EvsCodeOption[]> {
    return firstValueFrom(this.http.get<EvsCodeOption[]>(PARAM_CODES_URL, { params: { resumeSeq, paramType } }));
  }

  /** Phòng ban các đối tượng mà người đăng nhập đánh giá ở cấp affirmLevel (limit EVS_DEPT1..4). */
  getAffirmDepts(resumeSeq: string, affirmLevel: string): Promise<EvsCodeOption[]> {
    return firstValueFrom(this.http.get<EvsCodeOption[]>(AFFIRM_DEPTS_URL, { params: { resumeSeq, affirmLevel } }));
  }

  /** Cây phòng ban được phân quyền (ait:deptList limit="hr"). */
  async getDeptTree(): Promise<NzTreeNodeOptions[]> {
    return buildDeptTree(await this.deptService.getAuthorizedDepartments());
  }

}
