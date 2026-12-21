import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

/** 1 phòng ban của cây tổ chức hiện tại (OrgCodeOptionDto), danh sách đã sắp theo HR_DEPARTMENT.ORDERNO. */
export interface OrgTreeDept {
  code: string;
  name?: string | null;
  parentCode?: string | null;
}

/** Cùng API với "Cây sơ đồ tổ chức" /org/orgManage/viewCurrentOrgInfo - xem OrgChangeProcessController#getCurrentOrgTree(). */
const CURRENT_ORG_TREE_URL = '/org/orgManage/api/changeProcess/currentOrg/tree';

/** Cây tổ chức hiện tại, nhớ theo ngôn ngữ để các màn hình không phải tải lại. */
@Injectable({ providedIn: 'root' })
export class DeptTreeSelectService {
  private readonly http = inject(HttpClient);
  private readonly cache = new Map<string, Promise<OrgTreeDept[]>>();

  /** Lỗi tải -> trả rỗng (ô chọn vẫn dùng được danh sách phòng ban của trang) và lần sau tải lại. */
  getOrgTree(lang: string): Promise<OrgTreeDept[]> {
    let result = this.cache.get(lang);
    if (!result) {
      result = firstValueFrom(this.http.get<OrgTreeDept[]>(CURRENT_ORG_TREE_URL))
        .then((list) => list ?? [])
        .catch(() => {
          this.cache.delete(lang);
          return [];
        });
      this.cache.set(lang, result);
    }
    return result;
  }
}
