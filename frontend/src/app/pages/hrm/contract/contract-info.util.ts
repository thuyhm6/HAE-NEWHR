import { NzTreeNodeOptions } from 'ng-zorro-antd/core/tree';

import { AuthorizedDeptNode } from '../../ess/ar-personal-list/ar-personal-list.service';
import { ContractInfoRow } from './contract-info.service';

/**
 * Tiện ích dùng chung cho các màn hình hợp đồng (ký kết / gia hạn / thay đổi / tra cứu).
 * Thay cho các lệnh SQL gửi lên /hrm/recruitManage/doSql ở JSP cũ (ADD_MONTHS, MONTHS_BETWEEN) -
 * tính trực tiếp phía client theo đúng ngữ nghĩa hàm Oracle.
 */

/** Loại HĐ bắt buộc có ngày kết thúc (JSP cũ so sánh theo tên: thử việc, đào tạo, 1/2/3 năm). */
export const FIXED_TERM_CONTRACT_TYPES = new Set(['14014302', '123204', '14014303', '123203', '14015544']);
/** HĐ không xác định thời hạn - chọn loại này thì xoá ngày kết thúc. */
export const INDEFINITE_CONTRACT_TYPE = '14014305';
/** Số tháng tự cộng khi chọn loại HĐ (HĐ 1 năm / 2 năm / 3 năm). */
export const CONTRACT_TYPE_MONTHS: Record<string, number> = {
  '14014303': 12,
  '123203': 24,
  '14015544': 36,
};

/** Dòng đang chỉnh sửa trên lưới (các ô sysLog="select|date|text" của JSP cũ). */
export interface ContractEditRow {
  key: string;
  row: ContractInfoRow;
  contractTypeCode: string | null;
  startDate: Date | null;
  endDate: Date | null;
  contractId: string;
  signDate: Date | null;
  salary: string;
  remark: string;
}

export function toEditRow(key: string, row: ContractInfoRow): ContractEditRow {
  return {
    key,
    row,
    contractTypeCode: row.contractTypeCode || null,
    startDate: parseDmy(row.startContractDate),
    endDate: parseDmy(row.endContractDate),
    contractId: row.contractId ?? '',
    signDate: parseDmy(row.signDate),
    salary: row.salary ?? '',
    remark: row.remark ?? '',
  };
}

/** "dd/MM/yyyy" -> Date (null nếu rỗng/sai định dạng). */
export function parseDmy(value?: string | null): Date | null {
  if (!value) return null;
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value.trim());
  if (!m) return null;
  const date = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  return isNaN(date.getTime()) ? null : date;
}

/** Date -> "dd/MM/yyyy" (rỗng nếu null). */
export function formatDmy(date: Date | null | undefined): string {
  if (!date) return '';
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${date.getFullYear()}`;
}

function lastDayOfMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

/** Oracle ADD_MONTHS: ngày cuối tháng -> ngày cuối tháng đích; ngày vượt quá -> ngày cuối tháng đích. */
export function addMonths(date: Date, months: number): Date {
  const total = date.getFullYear() * 12 + date.getMonth() + months;
  const year = Math.floor(total / 12);
  const month = total - year * 12;
  const isLastDay = date.getDate() === lastDayOfMonth(date.getFullYear(), date.getMonth());
  const day = isLastDay ? lastDayOfMonth(year, month) : Math.min(date.getDate(), lastDayOfMonth(year, month));
  return new Date(year, month, day);
}

/** Oracle MONTHS_BETWEEN(d1, d2). */
export function monthsBetween(d1: Date, d2: Date): number {
  const months = (d1.getFullYear() - d2.getFullYear()) * 12 + (d1.getMonth() - d2.getMonth());
  const d1Last = d1.getDate() === lastDayOfMonth(d1.getFullYear(), d1.getMonth());
  const d2Last = d2.getDate() === lastDayOfMonth(d2.getFullYear(), d2.getMonth());
  if (d1.getDate() === d2.getDate() || (d1Last && d2Last)) {
    return months;
  }
  return months + (d1.getDate() - d2.getDate()) / 31;
}

/** Cộng tháng kiểu "cùng ngày của tháng đích" (vượt quá thì lấy ngày cuối tháng), KHÔNG snap ngày cuối tháng như Oracle. */
function addMonthsClamp(date: Date, months: number): Date {
  const total = date.getFullYear() * 12 + date.getMonth() + months;
  const year = Math.floor(total / 12);
  const month = total - year * 12;
  return new Date(year, month, Math.min(date.getDate(), lastDayOfMonth(year, month)));
}

/** Số tháng tròn của khoảng [start, end] (tính cả ngày end): n lớn nhất mà start + n tháng <= end + 1 ngày. */
export function fullMonthsBetween(start: Date, end: Date): number {
  const limit = addDays(end, 1).getTime();
  let n = (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth()) + 1;
  while (n > 0 && addMonthsClamp(start, n).getTime() > limit) n--;
  return n;
}

/**
 * Thời hạn hợp đồng - port từ calContractLength() JSP cũ: "x Năm" hoặc "x Năm y Tháng" (bỏ "0 Năm").
 * Bản cũ dùng TRUNC(MONTHS_BETWEEN(end + 1, start)) nên lệch khi ngày bắt đầu là cuối tháng
 * (vd. HĐ 31/10 -> 30/11 hay 31/01 -> 28/02 ra "0 Năm" thay vì "1 Tháng")
 * -> đổi sang đếm số tháng tròn theo lịch (fullMonthsBetween).
 */
export function contractLength(start: Date | null, end: Date | null, yearLabel: string, monthLabel: string): string {
  if (!start || !end || end.getTime() < start.getTime()) return '';
  const total = fullMonthsBetween(start, end);
  const years = Math.trunc(total / 12);
  const months = total % 12;
  if (years === 0) return `${months} ${monthLabel}`;
  if (months === 0) return `${years} ${yearLabel}`;
  return `${years} ${yearLabel} ${months} ${monthLabel}`;
}

/**
 * Ngày kết thúc tự tính khi đổi loại HĐ (onblur của ô select ở JSP cũ).
 * - undefined: giữ nguyên ngày kết thúc hiện tại.
 * - null: xoá ngày kết thúc (HĐ không xác định thời hạn).
 * @param minusOneDay true = ADD_MONTHS(start - 1, n) (viewNOContractInfo); false = ADD_MONTHS(start, n).
 * @param allowedTypes giới hạn các loại HĐ được tự tính (viewExpiredContract bỏ HĐ 2 năm).
 */
export function autoEndDate(
  typeCode: string | null,
  start: Date | null,
  minusOneDay: boolean,
  allowedTypes?: Set<string>,
): Date | null | undefined {
  if (!typeCode) return undefined;
  if (typeCode === INDEFINITE_CONTRACT_TYPE) return null;
  const months = CONTRACT_TYPE_MONTHS[typeCode];
  if (!months || !start || (allowedTypes && !allowedTypes.has(typeCode))) return undefined;
  return addMonths(minusOneDay ? addDays(start, -1) : start, months);
}

/** Dựng cây phòng ban từ danh sách phẳng được phân quyền (ArPersonalListService). */
export function buildDeptTree(flatList: AuthorizedDeptNode[]): NzTreeNodeOptions[] {
  const nodeMap = new Map<string, NzTreeNodeOptions>();
  const childKeys = new Map<string, string[]>();
  flatList.forEach((item) => nodeMap.set(item.id, { key: item.id, title: item.text, isLeaf: true }));
  const roots: NzTreeNodeOptions[] = [];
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
    if (children?.length) {
      node.isLeaf = false;
      node.children = children.map((childId) => nodeMap.get(childId)!).filter(Boolean);
    }
  });
  return roots;
}

/** Lương: để trống hoặc là số (cho phép dấu phẩy ngăn cách hàng nghìn). */
export function isValidSalary(value: string): boolean {
  const v = value.replace(/,/g, '').trim();
  return v === '' || /^\d+(\.\d+)?$/.test(v);
}

/** Lọc nhanh toàn bảng (ô "Lọc nhanh" của DataTables JSP cũ). */
export function quickFilterMatch(values: (string | number | undefined | null)[], text: string): boolean {
  const q = text.trim().toLowerCase();
  if (!q) return true;
  return values.some((v) => v !== undefined && v !== null && String(v).toLowerCase().includes(q));
}
