import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { SummaryItemRow } from '../summary-item/summary-item.service';

export interface SummaryFormulaRow {
  formularNo: string;
  itemNo: string;
  condition?: string;
  formular?: string;
}

export interface FormulaCode {
  code: string;
  name?: string;
}

export interface SummaryFormulaSaveRequest {
  formularNo: string | null;
  itemNo: string;
  condition: string;
  formular: string;
}

export interface SummaryFormulaResponse {
  success: boolean;
  messageKey?: string;
  message?: string;
}

/**
 * Mã cố định bản cũ thêm vào bảng đổi tên (SummaryFormulaSerImp#getSummaryFormulaToCN) - tên lấy theo i18n.
 */
export const SUMMARY_FORMULA_FIXED_CODES: { code: string; key: string; fallback: string }[] = [
  { code: 'ATT_ITEM.SHIFT_ID', key: 'ar.viewshift.title.banciID', fallback: 'ID ca' },
  { code: 'ATT_ITEM.SHIFT_NO', key: 'ar.viewCompanyCalendar.title.banci', fallback: 'Ca làm' },
  { code: 'ATT_ITEM.SHIFT_NAME', key: 'ar.viewSummaryFormula.code.shiftName', fallback: 'Tên ca' },
  { code: 'STA_ITEM.AR_MONTH', key: 'ar.viewSummaryFormula.code.arMonth', fallback: 'Tháng chấm công' },
  { code: 'ATT_ITEM.AR_DATE_STR', key: 'ar.viewSummaryFormula.code.arDate', fallback: 'Ngày chấm công' },
  { code: 'ATT_ITEM.STATUS_NAME', key: 'ar.viewSummaryFormula.code.statusName', fallback: 'Trạng thái nhân viên' },
  { code: 'ATT_ITEM.DATE_TYPE_NAME', key: 'ar.viewSummaryFormula.code.dateTypeName', fallback: 'Loại ngày' },
];

/** Từ khóa giữ nguyên khi đổi sang tên (GetMapByPaArUtil#formularToCN). */
const KEYWORDS = ['CASE', 'WHEN', 'THEN', 'ELSE', 'AND', 'OR', '<', '>', '=', '+', '-', '*', '/', '%', '(', ')'];

/**
 * Đổi mã trong công thức sang tên hiển thị - port StringUtil#changeLanguage (dự án cũ):
 * tách theo khoảng trắng (đệm quanh ngoặc/dấu phẩy), token không chứa dấu ' và có trong bảng mã thì thay bằng tên.
 */
export function formulaToDisplay(value: string | undefined | null, codeMap: ReadonlyMap<string, string>): string {
  if (!value) return '';
  const tokens = value.replace(/\(/g, '( ').replace(/\)/g, ' )').replace(/,/g, ' , ').trim().split(' ');
  return tokens
    .map((t) => {
      if (t.includes("'")) return t;
      if (KEYWORDS.includes(t)) return t;
      const name = codeMap.get(t) ?? codeMap.get(t.toUpperCase());
      return name ?? t;
    })
    .join(' ');
}

const ITEMS_URL = '/ar/attendanceSettings/api/staFormula/items';
const LIST_URL = '/ar/attendanceSettings/api/staFormula/list';
const DETAIL_URL = '/ar/attendanceSettings/api/staFormula/detail';
const ATT_ITEMS_URL = '/ar/attendanceSettings/api/staFormula/tools/attItems';
const BASIC_INFOS_URL = '/ar/attendanceSettings/api/staFormula/tools/basicInfos';
const CODE_NAMES_URL = '/ar/attendanceSettings/api/staFormula/codeNames';
const SAVE_URL = '/ar/attendanceSettings/api/staFormula/save';
const DELETE_URL = '/ar/attendanceSettings/api/staFormula/delete';

/**
 * Công thức tổng hợp (AR_STA_FORMULAR) - port từ ar/attendanceSettings/viewSummaryFormula.jsp,
 * viewFormulaList.jsp, add/updateSummaryFormulaView.jsp, ViewFormularTool.jsp (dự án cũ).
 * Backend: ArStaFormulaController.
 */
@Injectable({ providedIn: 'root' })
export class SummaryFormulaService {
  private readonly http = inject(HttpClient);

  getItems(): Promise<SummaryItemRow[]> {
    return firstValueFrom(this.http.get<SummaryItemRow[]>(ITEMS_URL));
  }

  getList(itemNo: string): Promise<SummaryFormulaRow[]> {
    return firstValueFrom(this.http.get<SummaryFormulaRow[]>(LIST_URL, { params: { itemNo } }));
  }

  getDetail(formularNo: string): Promise<SummaryFormulaRow> {
    return firstValueFrom(this.http.get<SummaryFormulaRow>(DETAIL_URL, { params: { formularNo } }));
  }

  getAttItems(): Promise<FormulaCode[]> {
    return firstValueFrom(this.http.get<FormulaCode[]>(ATT_ITEMS_URL));
  }

  getBasicInfos(): Promise<FormulaCode[]> {
    return firstValueFrom(this.http.get<FormulaCode[]>(BASIC_INFOS_URL));
  }

  getCodeNames(): Promise<FormulaCode[]> {
    return firstValueFrom(this.http.get<FormulaCode[]>(CODE_NAMES_URL));
  }

  save(payload: SummaryFormulaSaveRequest): Promise<SummaryFormulaResponse> {
    return firstValueFrom(this.http.post<SummaryFormulaResponse>(SAVE_URL, payload));
  }

  delete(formularNo: string): Promise<SummaryFormulaResponse> {
    return firstValueFrom(this.http.post<SummaryFormulaResponse>(DELETE_URL, null, { params: { formularNo } }));
  }
}
