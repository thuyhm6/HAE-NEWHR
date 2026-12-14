import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { NzTreeNodeOptions } from 'ng-zorro-antd/core/tree';
import { firstValueFrom } from 'rxjs';

import { buildOrgTree } from './org-tree.util';

export interface ResumeOption {
  no: string;
  resumeName?: string | null;
  changeDate?: string | null;
  activity?: string | null;
  activityName?: string | null;
}

export interface ResumeProcessInfo {
  no: string;
  copyFlag?: string | null;
  scflFlag?: string | null;
  sczzFlag?: string | null;
  qdzzFlag?: string | null;
  activity?: string | null;
  activityName?: string | null;
}

export interface CodeOption {
  code: string;
  name?: string | null;
  parentCode?: string | null;
}

export interface ExperienceRow {
  seq: string;
  resumeNo?: string | null;
  empId?: string | null;
  localName?: string | null;
  deptNo?: string | null;
  deptName?: string | null;
  oldDeptName?: string | null;
  costCenter?: string | null;
  costCenterName?: string | null;
  oldCostCenterName?: string | null;
  experienceType?: string | null;
  experienceTypeName?: string | null;
  postGradeName?: string | null;
  empOfficeName?: string | null;
  startDate?: string | null;
  remark?: string | null;
  isConfirm?: string | null;
  dateStarted?: string | null;
  updateDate?: string | null;
  updatedBy?: string | null;
}

export interface ExperienceFilter {
  resumeNo?: string | null;
  deptNo?: string | null;
  keyword?: string | null;
  experienceType?: string | null;
}

export interface ExperienceSaveItem {
  resumeNo?: string | null;
  seq: string;
  deptNo?: string | null;
  experienceType?: string | null;
  costCenter?: string | null;
  remark?: string | null;
}

export interface PreExperienceRow {
  seq: string;
  empId?: string | null;
  localName?: string | null;
  postGradeName?: string | null;
  startDate?: string | null;
  transCodeName?: string | null;
  remark?: string | null;
  deptNo?: string | null;
  deptName?: string | null;
  updatedBy?: string | null;
  updatedIp?: string | null;
  updateDate?: string | null;
}

export interface DeptChangeRow {
  seq: string;
  deptNo?: string | null;
  deptName?: string | null;
  currentDeptNo?: string | null;
  currentDeptName?: string | null;
  experienceName?: string | null;
  remark?: string | null;
  updateDate?: string | null;
}

export interface DeptChangeFilter {
  resumeNo?: string | null;
  flag?: string | null;
  deptNo?: string | null;
  experienceType?: string | null;
}

export interface ChangeDetailRow {
  deptNo?: string | null;
  deptName?: string | null;
  deptType?: string | null;
  costCenter?: string | null;
  costCenterName?: string | null;
  headDepartment?: string | null;
  empId?: string | null;
  localName?: string | null;
  empOfficeName?: string | null;
  postGradeName?: string | null;
  businessName?: string | null;
}

export interface DeptHistoryRow {
  changeDate?: string | null;
  experienceTypeName?: string | null;
  deptNo?: string | null;
  deptName?: string | null;
  localName?: string | null;
  empId?: string | null;
  empOfficeName?: string | null;
}

export interface WriteResponse {
  success: boolean;
  messageKey?: string;
  message?: string;
  count?: number;
  /** Mã lỗi nghiệp vụ (BusinessException.errorCode) - là message key để dịch. */
  errorKey?: string;
}

/** Thông tin phòng ban + trưởng bộ phận (tổ chức hiện tại / lịch sử). */
export interface OrgDeptInfo {
  deptNo: string;
  deptName?: string | null;
  parentDeptNo?: string | null;
  deptTypeName?: string | null;
  costCenterName?: string | null;
  workAreaName?: string | null;
  managerEmpId?: string | null;
  localName?: string | null;
  empId?: string | null;
  postGradeName?: string | null;
  empOfficeName?: string | null;
  empCnt?: string | null;
  updatedBy?: string | null;
  updatedIp?: string | null;
  updateDate?: string | null;
}

export interface OrgEmpInfo {
  personId?: string | null;
  empId?: string | null;
  localName?: string | null;
  deptNo?: string | null;
  deptName?: string | null;
  postGradeName?: string | null;
  empTypeName?: string | null;
  empOfficeName?: string | null;
  mainBusinessName?: string | null;
}

export interface CurrentOrgDetail {
  dept: OrgDeptInfo | null;
  employees: OrgEmpInfo[];
}

/** 1 phòng ban trên sơ đồ tổ chức (viewOrgInfo). */
export interface OrgChartNode {
  deptNo: string;
  parentDeptNo?: string | null;
  treeLevel?: number | null;
  pname?: string | null;
  managerEmpId?: string | null;
  localName?: string | null;
  postGradeName?: string | null;
  positionNoName?: string | null;
  photoPath?: string | null;
  empCnt?: string | null;
}

/** Form phòng ban màn Biên soạn tổ chức. */
export interface ComposeDept {
  deptNo: string;
  deptName?: string | null;
  parentDeptNo?: string | null;
  parentDeptName?: string | null;
  orgNameEng?: string | null;
  deptType?: string | null;
  orgLevel?: string | null;
  managerEmpId?: string | null;
  localName?: string | null;
  empId?: string | null;
  empTypeName?: string | null;
  empOfficeName?: string | null;
  isPartTime?: string | null;
  dateCreated?: string | null;
  costCenter?: string | null;
  orderNo?: string | null;
}

export interface ComposeEmp extends OrgEmpInfo {
  positionNoName?: string | null;
  postFamilyName?: string | null;
}

export interface ComposeSaveItem {
  resumeNo: string;
  newDept: boolean;
  deptNo: string;
  parentDeptNo?: string | null;
  orgNameEng: string;
  deptType: string;
  orgLevel?: string | null;
  managerPersonId?: string | null;
  isPartTime?: string | null;
  dateCreated?: string | null;
  costCenter?: string | null;
}

export interface ComposeAction {
  resumeNo: string;
  deptNo?: string | null;
  parentDeptNo?: string | null;
  deptNos?: string[];
  ids?: string[];
  type?: 'INIT' | 'ADD' | 'DELETE' | 'MOVE' | 'SAVE';
  newDeptNo?: string | null;
}

/** Mã trạng thái phiên bản đã xác nhận - bản cũ ẩn nút Lưu/Xóa khi resumeActivityInfo.ACTIVITY = '14013947'. */
export const RESUME_CONFIRMED = '14013947';

const BASE = '/org/orgManage/api/changeProcess';
const RESUMES_URL = `${BASE}/resumes`;
const PROCESS_URL = `${BASE}/process`;
const EXECUTE_URL = `${BASE}/execute`;
const RESUME_DEPTS_URL = `${BASE}/resumeDepts`;
const DEPTS_URL = `${BASE}/depts`;
const COST_CENTERS_URL = `${BASE}/costCenters`;
const EXPERIENCE_LIST_URL = `${BASE}/experience/list`;
const EXPERIENCE_SAVE_URL = `${BASE}/experience/save`;
const EXPERIENCE_DELETE_URL = `${BASE}/experience/delete`;
const PRE_EXPERIENCE_LIST_URL = `${BASE}/preExperience/list`;
const PRE_EXPERIENCE_SAVE_URL = `${BASE}/preExperience/save`;
const EMP_CHANGE_LIST_URL = `${BASE}/empChange/list`;
const DEPT_CHANGE_LIST_URL = `${BASE}/deptChange/list`;
const DEPT_CHANGE_SAVE_URL = `${BASE}/deptChange/save`;
const CHANGE_DETAIL_ORG_URL = `${BASE}/changeDetail/org`;
const CHANGE_DETAIL_EMP_URL = `${BASE}/changeDetail/emp`;
const ORG_HISTORY_DEPT_URL = `${BASE}/orgHistory/dept`;
const ORG_HISTORY_MANAGER_URL = `${BASE}/orgHistory/manager`;
const CURRENT_ORG_TREE_URL = `${BASE}/currentOrg/tree`;
const CURRENT_ORG_DETAIL_URL = `${BASE}/currentOrg/detail`;
const HISTORY_RESUME_NO_URL = `${BASE}/historyOrg/resumeNo`;
const HISTORY_TREE_URL = `${BASE}/historyOrg/tree`;
const HISTORY_DEPT_INFO_URL = `${BASE}/historyOrg/deptInfo`;
const HISTORY_EMPLOYEES_URL = `${BASE}/historyOrg/employees`;
const HISTORY_DEPT_LIST_URL = `${BASE}/historyOrg/deptList`;
const ORG_CHART_URL = `${BASE}/orgChart`;
const COMPOSE_URL = `${BASE}/compose`;

/**
 * Service dùng chung cho cụm màn hình "Quy trình thay đổi tổ chức" (viewResumeProcess,
 * viewOrgExperirnceInsideList, viewOrgPreExperirnceInsideList, viewEmpChangeInfoList, viewOrgChangeInfoList,
 * viewCommonOrgTreeInfo) - tất cả gọi chung OrgChangeProcessController nên gom 1 service thay vì lặp lại
 * dropdown phiên bản/phòng ban ở từng trang.
 */
@Injectable({ providedIn: 'root' })
export class OrgChangeProcessService {
  private readonly http = inject(HttpClient);

  getResumes(): Promise<ResumeOption[]> {
    return firstValueFrom(this.http.get<ResumeOption[]>(RESUMES_URL));
  }

  getProcess(resumeNo: string): Promise<ResumeProcessInfo | null> {
    return firstValueFrom(this.http.get<ResumeProcessInfo | null>(PROCESS_URL, { params: { resumeNo } }));
  }

  execute(resumeNo: string, type: string): Promise<WriteResponse> {
    return firstValueFrom(this.http.post<WriteResponse>(EXECUTE_URL, { resumeNo, type }));
  }

  getResumeDepts(resumeNo: string | null): Promise<CodeOption[]> {
    return firstValueFrom(this.http.get<CodeOption[]>(RESUME_DEPTS_URL, { params: this.params({ resumeNo }) }));
  }

  getDepts(): Promise<CodeOption[]> {
    return firstValueFrom(this.http.get<CodeOption[]>(DEPTS_URL));
  }

  getCostCenters(): Promise<CodeOption[]> {
    return firstValueFrom(this.http.get<CodeOption[]>(COST_CENTERS_URL));
  }

  getExperienceList(filter: ExperienceFilter): Promise<ExperienceRow[]> {
    return firstValueFrom(this.http.get<ExperienceRow[]>(EXPERIENCE_LIST_URL, { params: this.params({ ...filter }) }));
  }

  saveExperience(item: ExperienceSaveItem): Promise<WriteResponse> {
    return firstValueFrom(this.http.post<WriteResponse>(EXPERIENCE_SAVE_URL, item));
  }

  deleteExperiences(resumeNo: string | null, seqs: string[]): Promise<WriteResponse> {
    return firstValueFrom(this.http.post<WriteResponse>(EXPERIENCE_DELETE_URL, { resumeNo, seqs }));
  }

  getPreExperienceList(resumeNo: string | null): Promise<PreExperienceRow[]> {
    return firstValueFrom(
      this.http.get<PreExperienceRow[]>(PRE_EXPERIENCE_LIST_URL, { params: this.params({ resumeNo }) }),
    );
  }

  savePreExperiences(resumeNo: string, items: { seq: string; deptNo?: string | null }[]): Promise<WriteResponse> {
    return firstValueFrom(this.http.post<WriteResponse>(PRE_EXPERIENCE_SAVE_URL, { resumeNo, items }));
  }

  getEmpChangeList(resumeNo: string | null): Promise<ExperienceRow[]> {
    return firstValueFrom(this.http.get<ExperienceRow[]>(EMP_CHANGE_LIST_URL, { params: this.params({ resumeNo }) }));
  }

  getDeptChangeList(filter: DeptChangeFilter): Promise<DeptChangeRow[]> {
    return firstValueFrom(this.http.get<DeptChangeRow[]>(DEPT_CHANGE_LIST_URL, { params: this.params({ ...filter }) }));
  }

  saveDeptChanges(resumeNo: string | null, items: { seq: string; remark?: string | null }[]): Promise<WriteResponse> {
    return firstValueFrom(this.http.post<WriteResponse>(DEPT_CHANGE_SAVE_URL, { resumeNo, items }));
  }

  getChangeDetailOrg(resumeNo: string, deptNo: string | null): Promise<ChangeDetailRow[]> {
    return firstValueFrom(
      this.http.get<ChangeDetailRow[]>(CHANGE_DETAIL_ORG_URL, { params: this.params({ resumeNo, deptNo }) }),
    );
  }

  getChangeDetailEmp(resumeNo: string, deptNo: string | null): Promise<ChangeDetailRow[]> {
    return firstValueFrom(
      this.http.get<ChangeDetailRow[]>(CHANGE_DETAIL_EMP_URL, { params: this.params({ resumeNo, deptNo }) }),
    );
  }

  getDeptHistory(resumeNo: string, deptNo: string | null): Promise<DeptHistoryRow[]> {
    return firstValueFrom(
      this.http.get<DeptHistoryRow[]>(ORG_HISTORY_DEPT_URL, { params: this.params({ resumeNo, deptNo }) }),
    );
  }

  getDeptManagerHistory(resumeNo: string, deptNo: string | null): Promise<DeptHistoryRow[]> {
    return firstValueFrom(
      this.http.get<DeptHistoryRow[]>(ORG_HISTORY_MANAGER_URL, { params: this.params({ resumeNo, deptNo }) }),
    );
  }

  // ===== Tổ chức hiện tại / lịch sử / sơ đồ =====

  getCurrentOrgTree(): Promise<CodeOption[]> {
    return firstValueFrom(this.http.get<CodeOption[]>(CURRENT_ORG_TREE_URL));
  }

  getCurrentOrgDetail(deptNo: string | null): Promise<CurrentOrgDetail> {
    return firstValueFrom(this.http.get<CurrentOrgDetail>(CURRENT_ORG_DETAIL_URL, { params: this.params({ deptNo }) }));
  }

  getHistoryResumeNo(resumeDate: string | null): Promise<{ resumeNo: string | null; resumeDate: string }> {
    return firstValueFrom(
      this.http.get<{ resumeNo: string | null; resumeDate: string }>(HISTORY_RESUME_NO_URL, {
        params: this.params({ resumeDate }),
      }),
    );
  }

  getHistoryTree(resumeNo: string): Promise<CodeOption[]> {
    return firstValueFrom(this.http.get<CodeOption[]>(HISTORY_TREE_URL, { params: this.params({ resumeNo }) }));
  }

  getHistoryDeptInfo(resumeNo: string, deptNo: string | null, sonFlag: string): Promise<OrgDeptInfo[]> {
    return firstValueFrom(
      this.http.get<OrgDeptInfo[]>(HISTORY_DEPT_INFO_URL, { params: this.params({ resumeNo, deptNo, sonFlag }) }),
    );
  }

  getHistoryEmployees(resumeNo: string, deptNo: string | null, sonFlag: string): Promise<OrgEmpInfo[]> {
    return firstValueFrom(
      this.http.get<OrgEmpInfo[]>(HISTORY_EMPLOYEES_URL, { params: this.params({ resumeNo, deptNo, sonFlag }) }),
    );
  }

  getHistoryDeptList(resumeNo: string): Promise<OrgDeptInfo[]> {
    return firstValueFrom(this.http.get<OrgDeptInfo[]>(HISTORY_DEPT_LIST_URL, { params: this.params({ resumeNo }) }));
  }

  getOrgChart(deptNo: string | null): Promise<OrgChartNode[]> {
    return firstValueFrom(this.http.get<OrgChartNode[]>(ORG_CHART_URL, { params: this.params({ deptNo }) }));
  }

  // ===== Biên soạn tổ chức (viewComposeOrg) =====

  getComposeDept(resumeNo: string, deptNo: string | null): Promise<{ dept: ComposeDept | null; employees: ComposeEmp[] }> {
    return firstValueFrom(
      this.http.get<{ dept: ComposeDept | null; employees: ComposeEmp[] }>(`${COMPOSE_URL}/dept`, {
        params: this.params({ resumeNo, deptNo }),
      }),
    );
  }

  checkComposeManager(resumeNo: string, deptNo: string | null, personId: string): Promise<{ count: number }> {
    return firstValueFrom(
      this.http.get<{ count: number }>(`${COMPOSE_URL}/checkManager`, { params: this.params({ resumeNo, deptNo, personId }) }),
    );
  }

  saveComposeDept(item: ComposeSaveItem): Promise<WriteResponse> {
    return firstValueFrom(this.http.post<WriteResponse>(`${COMPOSE_URL}/save`, item));
  }

  deleteComposeDept(resumeNo: string, deptNo: string): Promise<WriteResponse> {
    return firstValueFrom(
      this.http.post<WriteResponse>(`${COMPOSE_URL}/delete`, null, { params: this.params({ resumeNo, deptNo }) }),
    );
  }

  moveComposeEmployees(action: ComposeAction): Promise<WriteResponse> {
    return firstValueFrom(this.http.post<WriteResponse>(`${COMPOSE_URL}/moveEmp`, action));
  }

  getSiblingDepts(resumeNo: string, parentDeptNo: string | null): Promise<CodeOption[]> {
    return firstValueFrom(
      this.http.get<CodeOption[]>(`${COMPOSE_URL}/siblings`, { params: this.params({ resumeNo, parentDeptNo }) }),
    );
  }

  saveDeptOrder(action: ComposeAction): Promise<WriteResponse> {
    return firstValueFrom(this.http.post<WriteResponse>(`${COMPOSE_URL}/order`, action));
  }

  mergeDepts(action: ComposeAction): Promise<WriteResponse> {
    return firstValueFrom(this.http.post<WriteResponse>(`${COMPOSE_URL}/merge`, action));
  }

  splitDept(action: ComposeAction): Promise<WriteResponse> {
    return firstValueFrom(this.http.post<WriteResponse>(`${COMPOSE_URL}/split`, action));
  }

  getSplitTemp(resumeNo: string, deptNo: string | null): Promise<ComposeEmp[]> {
    return firstValueFrom(
      this.http.get<ComposeEmp[]>(`${COMPOSE_URL}/splitTemp`, { params: this.params({ resumeNo, deptNo }) }),
    );
  }

  /** Dựng cây phòng ban (nz-tree / nz-tree-select) từ danh sách phẳng CodeOption - tái sử dụng buildOrgTree. */
  buildDeptTree(list: CodeOption[]): NzTreeNodeOptions[] {
    return buildOrgTree(
      list.map((d) => ({ deptNo: d.code, parentDeptNo: d.parentCode, orgNameLocal: d.name ? `${d.name}` : d.code })),
    );
  }

  /** Nhãn phiên bản giống bản cũ: "NO   RESUME_NAME". */
  resumeLabel(r: ResumeOption): string {
    return `${r.no}   ${r.resumeName ?? ''}`.trim();
  }

  private params(obj: Record<string, string | null | undefined>): Record<string, string> {
    const out: Record<string, string> = {};
    Object.entries(obj).forEach(([k, v]) => {
      if (v !== null && v !== undefined && String(v).trim() !== '') out[k] = String(v).trim();
    });
    return out;
  }
}
