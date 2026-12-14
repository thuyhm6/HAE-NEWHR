import { Component } from '@angular/core';

import {
  MONTH_COUNT_IMPORTS,
  MonthCountInfoListComponent,
} from '../../../ess/month-count-info-list/month-count-info-list.component';
import { MONTH_COUNT_COMPANY_URLS, MonthCountApiUrls } from '../../../ess/month-count-info-list/month-count-info-list.service';

/**
 * Thống kê vào làm / nghỉ việc theo tháng TOÀN CÔNG TY cho người phụ trách HR (/hrm/approve/hrCountInfoList).
 * Giao diện/chức năng giống hệt /ess/viewDept/monthCountInfoList nên kế thừa MonthCountInfoListComponent và
 * dùng chung template/scss; chỉ đổi bộ URL API (HrCountInfoController - bỏ phân quyền phòng ban,
 * cây phòng ban toàn công ty).
 * Id phần tử dùng chung tiền tố "mcil-" với trang ESS: chấp nhận được vì tab bị ẩn đã được
 * TabRouteReuseStrategy tách khỏi DOM, 2 trang không cùng tồn tại trong DOM.
 */
@Component({
  selector: 'app-hr-count-info-list',
  standalone: true,
  imports: MONTH_COUNT_IMPORTS,
  templateUrl: '../../../ess/month-count-info-list/month-count-info-list.component.html',
  styleUrl: '../../../ess/month-count-info-list/month-count-info-list.component.scss',
})
export class HrCountInfoListComponent extends MonthCountInfoListComponent {
  protected override readonly apiUrls: MonthCountApiUrls = MONTH_COUNT_COMPANY_URLS;
  protected override readonly exportFilePrefix: string = 'company_month_join_leave';
}
