import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { DashboardBirthday } from '../../dashboard/dashboard-home.service';
import { toParams } from '../manage-emp-position-info-list/manage-emp-position-info-list.service';

/** Dòng sinh nhật - dùng lại interface của trang chủ (cùng query "getBirthdayList"). */
export type BirthListRow = DashboardBirthday;

export interface BirthListFilter {
  /** Tháng 1-12; bỏ trống = tháng hiện tại. */
  month?: string;
  keyword?: string;
}

const LIST_URL = '/ess/empinfo/api/birthList/list';

/** API trang Danh sách sinh nhật (/ess/empinfo/viewBrithList) - xem EssBirthListController. */
@Injectable({ providedIn: 'root' })
export class BirthListService {
  private readonly http = inject(HttpClient);

  getList(filter: BirthListFilter): Promise<BirthListRow[]> {
    return firstValueFrom(this.http.get<BirthListRow[]>(LIST_URL, { params: toParams(filter) }));
  }
}
