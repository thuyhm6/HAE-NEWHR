import { formatDate } from '@angular/common';

import { I18nService } from '../i18n/i18n.service';

/**
 * Helper dùng chung cho các màn hình danh sách ESS port từ JSP (Hanwha_HAE):
 * tên thứ trong tuần, định dạng số Oracle, sắp xếp cột ngày DD/MM/YYYY, lọc nhanh.
 */

/** Key i18n thứ trong tuần theo AR_CALENDER.IWEEK / TO_CHAR(D) - 1 (0 = Chủ nhật) - giống JSP cũ. */
const WEEK_KEYS: [string, string][] = [
  ['ar.week.XINGQIRI.b', 'Chủ Nhật'],
  ['ar.week.XINGQIYI.b', 'Thứ 2'],
  ['ar.week.XINGQIER.b', 'Thứ 3'],
  ['ar.week.XINGQISAN.b', 'Thứ 4'],
  ['ar.week.XINGQISI.b', 'Thứ 5'],
  ['ar.week.XINGQIWU.b', 'Thứ 6'],
  ['ar.week.XINGQILIU.b', 'Thứ 7'],
];

export function weekLabel(i18n: I18nService, iweek: string | number | null | undefined): string {
  if (iweek == null || iweek === '') return '';
  const k = WEEK_KEYS[Number(iweek)];
  return k ? i18n.t(k[0], k[1]) : String(iweek);
}

/** Oracle TO_CHAR(0.5) trả ".5" -> "0.5". */
export function oracleNumber(v: string | number | null | undefined): string {
  if (v == null || v === '') return '';
  const s = String(v);
  if (s.startsWith('.')) return `0${s}`;
  if (s.startsWith('-.')) return `-0${s.slice(1)}`;
  return s;
}

/** Chuỗi "DD/MM/YYYY[ HH24:MI]" -> "YYYYMMDD[ HH24:MI]" để so sánh. */
export function dateSortKey(v: unknown): string {
  const s = String(v ?? '');
  const m = /^(\d{2})[/.](\d{2})[/.](\d{4})(.*)$/.exec(s);
  return m ? `${m[3]}${m[2]}${m[1]}${m[4]}` : s;
}

type Row = object;
export const sortByText = <T extends Row>(key: keyof T) => (a: T, b: T) =>
  String(a[key] ?? '').localeCompare(String(b[key] ?? ''));
export const sortByNumber = <T extends Row>(key: keyof T) => (a: T, b: T) =>
  Number(a[key] ?? 0) - Number(b[key] ?? 0);
export const sortByDate = <T extends Row>(key: keyof T) => (a: T, b: T) =>
  dateSortKey(a[key]).localeCompare(dateSortKey(b[key]));

/** Lọc nhanh toàn bảng (thay ô "Lọc nhanh" DataTables bản cũ). */
export function quickFilterRows<T extends Row>(rows: T[], keyword: string): T[] {
  const kw = keyword.trim().toLowerCase();
  if (!kw) return rows;
  return rows.filter((r) => matchKeyword(r, kw, 2));
}

/** So khớp từ khóa với giá trị, kể cả dữ liệu lồng (dòng dạng { raw: ... }) và ngày theo định dạng hiển thị. */
function matchKeyword(v: unknown, kw: string, depth: number): boolean {
  if (v == null || typeof v === 'boolean' || typeof v === 'function') return false;
  if (v instanceof Date) return !isNaN(v.getTime()) && formatDate(v, 'dd/MM/yyyy HH:mm', 'en-US').includes(kw);
  if (typeof v === 'object') return depth > 0 && Object.values(v).some((x) => matchKeyword(x, kw, depth - 1));
  return String(v).toLowerCase().includes(kw);
}

export function toDdMmYyyy(value: Date | null | undefined): string | undefined {
  return value ? formatDate(value, 'dd/MM/yyyy', 'en-US') : undefined;
}

/** "DD/MM/YYYY" -> Date. */
export function parseDdMmYyyy(v: string | null | undefined): Date | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})/.exec(v ?? '');
  return m ? new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1])) : null;
}

export function firstDayOfMonth(d = new Date()): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

export function lastDayOfMonth(d = new Date()): Date {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0);
}

/** Phòng ban được phân quyền (AuthorizedDeptNode từ /ar/attendanceSettings/api/arSupervisor/authorized-departments). */
export interface FlatDeptNode {
  id: string;
  text: string;
  parent: string;
}

/** Danh sách phòng ban phẳng -> cây cho nz-tree-select (thay ait:deptList + deptTreeIcon bản cũ). */
export function buildDeptTreeNodes(flatList: FlatDeptNode[]): { key: string; title: string; isLeaf: boolean; children?: unknown[] }[] {
  type Node = { key: string; title: string; isLeaf: boolean; children?: Node[] };
  const nodeMap = new Map<string, Node>();
  flatList.forEach((item) => nodeMap.set(item.id, { key: item.id, title: item.text, isLeaf: true }));
  const roots: Node[] = [];
  flatList.forEach((item) => {
    const node = nodeMap.get(item.id)!;
    const parent = item.parent && item.parent !== '0' ? nodeMap.get(item.parent) : undefined;
    if (parent && parent !== node) {
      parent.children = [...(parent.children ?? []), node];
      parent.isLeaf = false;
    } else {
      roots.push(node);
    }
  });
  return roots;
}

/** Date -> 'yyyy/MM/dd' (định dạng WdatePicker bản cũ, các SQL cũ so sánh TO_CHAR(..., 'YYYY/MM/DD')). */
export function toYyyyMmDdSlash(value: Date | null | undefined): string | undefined {
  return value ? formatDate(value, 'yyyy/MM/dd', 'en-US') : undefined;
}

/** Tải blob về máy dạng `<baseName>_yyyyMMddHHmmss.xlsx`. */
export function downloadXlsx(blob: Blob, baseName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${baseName}_${formatDate(new Date(), 'yyyyMMddHHmmss', 'en-US')}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * URL xuất Excel theo SQL Master (thay /disc/autoExcel/exportLOtImportExcel?SQL_SEQMEAN=... bản cũ).
 * params = các field form tìm kiếm bản cũ đã bỏ tiền tố "seach_" (đúng tên tham số SQL Master);
 * ADMIN_ID / CPNY_ID do server tự lấy từ session.
 */
export function buildSqlMasterExportUrl(sqlSeq: string, params: Record<string, string | null | undefined>): string {
  const clean: Record<string, string> = {};
  Object.entries(params).forEach(([k, v]) => (clean[k] = v ?? ''));
  const qs = new URLSearchParams({ sqlSeq, paramsJson: JSON.stringify(clean) });
  return `/disc/api/sqlMaster/export?${qs.toString()}`;
}
