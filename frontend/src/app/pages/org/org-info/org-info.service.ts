import { Injectable, inject } from '@angular/core';

import { OrgChangeProcessService, OrgChartNode } from '../org-change-process.service';

export interface OrgNodeRow {
  id: string;
  parentId?: string | null;
  name?: string | null;
  /** Chức vụ trưởng phòng (POST_GRADE_NAME). */
  title?: string | null;
  type: string;
  code?: string | null;
  managerName?: string | null;
  managerId?: string | null;
  imageUrl?: string | null;
  /** Số nhân viên PKG_RESUME_PROCESS.GET_EMP_CNT - bản cũ hiển thị "Tên phòng ban(EMP_CNT)". */
  empCnt?: string | null;
  level: number;
  children?: OrgNodeRow[];
}

/**
 * Sơ đồ tổ chức (viewOrgInfo) - lấy dữ liệu từ OrgChangeProcessController#getOrgChart (port select "getDeptInfo"
 * dự án cũ: chỉ phòng ban, kèm trưởng phòng/ảnh/số nhân viên) rồi dựng thành cây OrgNodeRow cho d3.
 */
@Injectable({ providedIn: 'root' })
export class OrgInfoService {
  private readonly service = inject(OrgChangeProcessService);

  async getChartTree(deptNo: string | null): Promise<OrgNodeRow[]> {
    const list = (await this.service.getOrgChart(deptNo)) ?? [];
    return this.toTree(list);
  }

  /** Danh sách phẳng (đã theo thứ tự CONNECT BY) -> cây; node không có cha trong danh sách là gốc. */
  private toTree(list: OrgChartNode[]): OrgNodeRow[] {
    const map = new Map<string, OrgNodeRow>();
    list.forEach((d) =>
      map.set(d.deptNo, {
        id: d.deptNo,
        parentId: d.parentDeptNo ?? null,
        name: d.pname ?? d.deptNo,
        title: d.postGradeName?.trim() || null,
        type: 'DEPT',
        code: d.deptNo,
        managerName: d.localName ?? null,
        managerId: d.managerEmpId ?? null,
        imageUrl: d.photoPath ?? null,
        empCnt: d.empCnt ?? null,
        level: Math.max(0, (d.treeLevel ?? 1) - 1),
        children: [],
      }),
    );
    const roots: OrgNodeRow[] = [];
    list.forEach((d) => {
      const node = map.get(d.deptNo)!;
      const parent = d.parentDeptNo ? map.get(d.parentDeptNo) : undefined;
      if (parent && parent !== node) parent.children!.push(node);
      else roots.push(node);
    });
    return roots;
  }
}
