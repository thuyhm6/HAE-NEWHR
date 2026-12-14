import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { toHttpParams } from '../../ess/leave-confirm/leave-confirm.service';
import { DataTablesResponse, ImportFromDeviceResponse } from '../card-record-for-self/card-record-for-self.service';

/** 1 dòng quẹt thẻ suất ăn (AR_MAC_RECORDS_MEAL_HAE). */
export interface CardRecordMealRow {
  recordNo?: string;
  cardNo?: string;
  localName?: string;
  deptName?: string;
  postGradeName?: string;
  /** Day (COMPARE_DATE) */
  compareDate?: string;
  /** Ngày công (AR_DATE_STR) */
  arDateStr?: string;
  rDate?: string;
  rTime?: string;
  /** Gate */
  remark?: string;
  /** Breakfast / Lunch / Dinner / Night_meal / Unknown */
  mealType?: string;
}

export interface CardRecordMealFilter {
  keyword?: string;
  deptNo?: string;
  /** yyyy-MM-dd */
  fromDate?: string;
  /** yyyy-MM-dd */
  toDate?: string;
}

const LIST_URL = '/ar/attendanceMintenance/api/macRecordEat/list';
const EXPORT_LIST_URL = '/ar/attendanceMintenance/api/macRecordEat/exportList';
const IMPORT_URL = '/ar/attendanceMintenance/api/macRecordEat/importFromDevice';

/**
 * Tra cứu quẹt thẻ suất ăn - port từ JSP viewArCardRecordMeal.jsp (ArCardRecordCtroller#viewArCardRecordMealList) dự án cũ.
 */
@Injectable({ providedIn: 'root' })
export class CardRecordMealService {
  private readonly http = inject(HttpClient);

  getPageList(filter: CardRecordMealFilter, draw: number, start: number, length: number): Promise<DataTablesResponse<CardRecordMealRow>> {
    return firstValueFrom(
      this.http.get<DataTablesResponse<CardRecordMealRow>>(LIST_URL, {
        params: toHttpParams({ ...filter, draw: String(draw), start: String(start), length: String(length) }),
      }),
    );
  }

  /** Toàn bộ dữ liệu theo bộ lọc (xuất Excel). */
  getExportList(filter: CardRecordMealFilter): Promise<CardRecordMealRow[]> {
    return firstValueFrom(this.http.get<CardRecordMealRow[]>(EXPORT_LIST_URL, { params: toHttpParams({ ...filter }) }));
  }

  /** Đọc dữ liệu quẹt thẻ nhà ăn từ máy chủ (insertMacRecordMealList của JSP), ngày yyyy-MM-dd. */
  importFromDevice(fromDate: string, toDate: string): Promise<ImportFromDeviceResponse> {
    return firstValueFrom(this.http.post<ImportFromDeviceResponse>(IMPORT_URL, null, { params: { fromDate, toDate } }));
  }
}
