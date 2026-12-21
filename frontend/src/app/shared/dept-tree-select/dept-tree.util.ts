import { NzTreeNodeOptions } from 'ng-zorro-antd/core/tree';

import { OrgTreeDept } from './dept-tree-select.service';

export interface DeptTree {
  nodes: NzTreeNodeOptions[];
  /** Phòng ban trang cho phép chọn (được phân quyền). Phòng ban cha chỉ thêm vào để đủ phân cấp thì không có ở đây. */
  allowed: Set<string>;
}

/**
 * Sắp lại danh sách phòng ban của trang theo đúng phân cấp + thứ tự của cây tổ chức hiện tại.
 * Phòng ban cha không được phân quyền vẫn hiện để giữ phân cấp, nhưng không được đưa vào điều kiện tìm kiếm.
 * Phòng ban không còn trong cây tổ chức (vd. của phiên bản tổ chức cũ) giữ vị trí như cây của trang.
 */
export function mergeDeptTree(pageNodes: NzTreeNodeOptions[], org: OrgTreeDept[]): DeptTree {
  const page = new Map<string, { title: string; parent: string | null }>();
  const collect = (list: NzTreeNodeOptions[], parent: string | null): void =>
    list.forEach((n) => {
      page.set(n.key, { title: n.title, parent });
      collect(n.children ?? [], n.key);
    });
  collect(pageNodes, null);

  const orgMap = new Map(org.map((d) => [d.code, d]));
  const ancestors = new Set<string>();
  page.forEach((_, key) => {
    let parent = orgMap.get(key)?.parentCode;
    while (parent && orgMap.has(parent) && !ancestors.has(parent)) {
      ancestors.add(parent);
      parent = orgMap.get(parent)?.parentCode;
    }
  });

  const items: { key: string; title: string; parent: string | null }[] = [];
  org.forEach((d) => {
    if (page.has(d.code) || ancestors.has(d.code)) {
      items.push({ key: d.code, title: d.name || page.get(d.code)?.title || d.code, parent: d.parentCode ?? null });
    }
  });
  page.forEach((p, key) => {
    if (!orgMap.has(key)) items.push({ key, title: p.title, parent: p.parent });
  });

  const nodeMap = new Map<string, NzTreeNodeOptions>();
  items.forEach((i) => nodeMap.set(i.key, { key: i.key, title: i.title, isLeaf: true }));
  const nodes: NzTreeNodeOptions[] = [];
  items.forEach((i) => {
    const node = nodeMap.get(i.key)!;
    const parent = i.parent && i.parent !== i.key ? nodeMap.get(i.parent) : undefined;
    if (parent) {
      (parent.children ??= []).push(node);
      parent.isLeaf = false;
    } else {
      nodes.push(node);
    }
  });
  return { nodes, allowed: new Set(page.keys()) };
}
