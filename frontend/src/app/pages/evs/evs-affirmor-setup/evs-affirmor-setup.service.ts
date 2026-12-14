import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export interface EvsAffirmorRow {
  seq?: string;
  resumeSeq?: string;
  personId?: string;
  empid?: string;
  localName?: string;
  deptno?: string;
  deptname?: string;
  postGradeName?: string;
  positionName?: string;
  dateStarted?: string;
  listTypeName?: string;
  evsGroupName?: string;
  evsOccGroupName?: string;
  updateDate?: string;
  updatedBy?: string;
  localName1?: string;
  postGradeName1?: string;
  personId1?: string;
  localName2?: string;
  postGradeName2?: string;
  personId2?: string;
}

export interface EvsAffirmorFilter {
  resumeSeq: string;
  evsType: string;
  searchDeptNo: string;
  sonFlag: string;
  /** 0 = tra cứu đối tượng chưa đăng ký (EVS_OBJECT_BAK), 1 = bình thường */
  searchType: string;
}

/** Dòng gửi lưu - saveEvsObjectInfo bản cũ: người đánh giá cấp 1, 2 + loại bảng / nhóm ĐG / nhóm nghề. */
export interface EvsAffirmorSaveItem {
  seq: string;
  resumeSeq: string;
  personId1: string;
  personId2: string;
  listTypeName: string;
  evsGroupName: string;
  evsOccGroupName: string;
}

export interface EvsActionResponse {
  success?: boolean;
  message?: string;
  messageKey?: string;
  errors?: string[];
}

const BASE_URL = '/evs/manage/api/affirmorSetup';
const AUTHORIZED_DEPTS_URL = '/ar/attendanceSettings/api/arSupervisor/authorized-departments';

/** Phòng ban được phân quyền (dạng phẳng) - giữ lại vì các trang PA / evs-result đang dùng chung. */
export interface AuthorizedDeptNode {
  id: string;
  text: string;
  parent: string;
}

/** Thiết lập đối tượng & người đánh giá - port evs/manage/viewEvsAffirmorSetup.jsp dự án cũ. */
@Injectable({ providedIn: 'root' })
export class EvsAffirmorSetupService {
  private readonly http = inject(HttpClient);

  // ── Cây phòng ban: giữ nguyên API cũ vì nhiều trang PA + evs-result inject service này để dùng lại ──

  getAuthorizedDepartments(): Promise<AuthorizedDeptNode[]> {
    return firstValueFrom(this.http.get<AuthorizedDeptNode[]>(AUTHORIZED_DEPTS_URL));
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  buildDeptTree(flatList: AuthorizedDeptNode[]): { key: string; title: string; isLeaf?: boolean; children?: any[] }[] {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const nodeMap = new Map<string, any>();
    const childKeys = new Map<string, string[]>();
    flatList.forEach((item) => nodeMap.set(item.id, { key: item.id, title: item.text, isLeaf: true }));
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const roots: any[] = [];
    flatList.forEach((item) => {
      if (item.parent && item.parent !== '0' && nodeMap.has(item.parent)) {
        const siblings = childKeys.get(item.parent) ?? [];
        siblings.push(item.id);
        childKeys.set(item.parent, siblings);
      } else {
        const node = nodeMap.get(item.id);
        if (node) roots.push(node);
      }
    });
    nodeMap.forEach((node, id) => {
      const children = childKeys.get(id);
      if (children && children.length) {
        node.isLeaf = false;
        node.children = children.map((cid) => nodeMap.get(cid)).filter(Boolean);
      }
    });
    return roots;
  }

  getList(filter: EvsAffirmorFilter): Promise<EvsAffirmorRow[]> {
    return firstValueFrom(this.http.get<EvsAffirmorRow[]>(`${BASE_URL}/list`, { params: { ...filter } }));
  }

  saveAll(list: EvsAffirmorSaveItem[]): Promise<EvsActionResponse> {
    return firstValueFrom(this.http.post<EvsActionResponse>(`${BASE_URL}/save`, list));
  }

  addObject(payload: { resumeSeq: string; personId: string; personId1?: string | null; personId2?: string | null }): Promise<EvsActionResponse> {
    return firstValueFrom(this.http.post<EvsActionResponse>(`${BASE_URL}/addObject`, payload));
  }

  createTarget(resumeSeq: string): Promise<EvsActionResponse> {
    return firstValueFrom(this.http.post<EvsActionResponse>(`${BASE_URL}/createTarget`, { resumeSeq }));
  }

  evsStart(resumeSeq: string): Promise<EvsActionResponse> {
    return firstValueFrom(this.http.post<EvsActionResponse>(`${BASE_URL}/evsStart`, { resumeSeq }));
  }

  sendEmail(resumeSeq: string): Promise<EvsActionResponse> {
    return firstValueFrom(this.http.post<EvsActionResponse>(`${BASE_URL}/sendEmail`, { resumeSeq }));
  }

  deleteObjects(seqList: string[]): Promise<EvsActionResponse> {
    return firstValueFrom(this.http.post<EvsActionResponse>(`${BASE_URL}/delete`, seqList));
  }

  importExcel(file: File, resumeSeq: string): Promise<EvsActionResponse> {
    const formData = new FormData();
    formData.append('file', file);
    return firstValueFrom(this.http.post<EvsActionResponse>(`${BASE_URL}/importExcel`, formData, { params: { resumeSeq } }));
  }
}
