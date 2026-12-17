import { formatDate } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzTreeNodeOptions } from 'ng-zorro-antd/core/tree';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTreeSelectModule } from 'ng-zorro-antd/tree-select';
import * as XLSX from 'xlsx';

import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../../../core/config/table-pagination.config';
import { I18nService } from '../../../../i18n/i18n.service';
import { EmpSearchInputComponent } from '../../../../shared/emp-search-input/emp-search-input.component';
import { buildDeptTreeNodes, quickFilterRows, sortByText } from '../../../../shared/ess-list-utils';
import { ArPersonalListService } from '../../../ess/ar-personal-list/ar-personal-list.service';
import { AttendanceExForBatchService, SyCodeOption } from '../../../ess/attendance-ex-for-batch/attendance-ex-for-batch.service';
import { InfoSearchRow, InfoSearchService } from '../info-search/info-search.service';

/** SY_CODE cha của Loại cam kết (ait:SelectSyCodeByCpnyID parentNo="123221" bản cũ). */
const ACTIVITY_PARENT = '123221';

interface CpsColumn {
  key: keyof InfoSearchRow;
  titleKey: string;
  fallback: string;
  width: string;
  center?: boolean;
}

/**
 * Tra cứu xác nhận cam kết tuân thủ /hrm/empinfo/ComplianceSearch - port ComplianceSearch(.jsp)
 * (EmpInfoCtroller#ComplianceSearch) dự án cũ, giữ nguyên chức năng:
 * - Lọc: Mã NV/Họ tên, Phòng ban (+ gồm phòng ban dưới), Loại (SY_CODE 123221, có "Tất cả"),
 *   Năm (ait:date yearPlus=10: năm hiện tại -2 .. +10, mặc định năm hiện tại, không có "Tất cả").
 * - Mỗi nhân viên / loại cam kết hiển thị lần xác nhận mới nhất (SY_LOGIN_COMMIT_INFO).
 * - Mở trang chưa tải dữ liệu (bản cũ FLAG=1 mới truy vấn); Tổng; Lọc nhanh + sắp xếp cột như DataTables.
 * - Xuất Excel: bản cũ gọi autoExcel SQL_SEQMEAN=368 không kèm điều kiện; ở đây xuất .xlsx các dòng đang hiển thị.
 * Khác bản cũ: bấm Mã NV bản cũ mở popup /hrm/empinfo/viewPromisePrint nhưng dự án cũ không có JSP viewPromisePrint
 * (trang in lỗi) -> Mã NV hiển thị dạng chữ thường.
 *
 * Dùng chung API của nhóm tra cứu info-search (kind = compliance). ID phần tử: tiền tố "cps-".
 */
@Component({
  selector: 'app-compliance-search',
  standalone: true,
  imports: [
    FormsModule,
    EmpSearchInputComponent,
    NzButtonModule,
    NzCardModule,
    NzCheckboxModule,
    NzIconModule,
    NzInputModule,
    NzSelectModule,
    NzTableModule,
    NzTreeSelectModule,
  ],
  templateUrl: './compliance-search.component.html',
})
export class ComplianceSearchComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;

  private readonly service = inject(InfoSearchService);
  private readonly deptService = inject(ArPersonalListService);
  private readonly codeService = inject(AttendanceExForBatchService);
  private readonly message = inject(NzMessageService);
  protected readonly i18n = inject(I18nService);

  /** Cột bảng theo thứ tự ComplianceSearch.jsp. */
  protected readonly columns: CpsColumn[] = [
    { key: 'empId', titleKey: 'hrm.empinfo.empid', fallback: 'Mã nhân viên', width: '110px' },
    { key: 'localName', titleKey: 'inct.salesman.empName', fallback: 'Họ tên nhân viên', width: '170px' },
    { key: 'team', titleKey: '', fallback: 'TEAM', width: '170px' },
    { key: 'part', titleKey: '', fallback: 'PART', width: '170px' },
    { key: 'cell', titleKey: '', fallback: 'CELL', width: '170px' },
    { key: 'postGradeName', titleKey: 'ess.trans.title.plualityPositionName', fallback: 'Chức vụ', width: '130px' },
    { key: 'positionName', titleKey: 'ess.trans.title.plualityDutyName', fallback: 'Chức danh', width: '140px' },
    { key: 'year', titleKey: 'inct.salesman.year', fallback: 'Năm', width: '80px', center: true },
    { key: 'activityName', titleKey: 'sys.arAffirmPost.title.classification', fallback: 'Phân loại', width: '200px' },
    { key: 'signedTime', titleKey: 'ess.workgroup.title.duration', fallback: 'Thời gian', width: '140px', center: true },
    { key: 'ip', titleKey: '', fallback: 'IP', width: '130px' },
  ];
  protected readonly scrollX = `${this.columns.reduce((sum, c) => sum + parseInt(c.width, 10), 60)}px`;
  // signedTime dạng DD/MM/YYYY HH24:MI -> sắp theo khóa YYYYMMDDHHmm.
  protected readonly sortFns = this.columns.map((c) =>
    c.key === 'signedTime'
      ? (a: InfoSearchRow, b: InfoSearchRow) => this.timeKey(a.signedTime).localeCompare(this.timeKey(b.signedTime))
      : sortByText<InfoSearchRow>(c.key),
  );

  /** Năm hiện tại -2 .. +10 (ait:date yearPlus="10", yearMinus mặc định 2). */
  protected readonly yearOptions: string[] = (() => {
    const y = new Date().getFullYear();
    return Array.from({ length: 13 }, (_, i) => String(y - 2 + i));
  })();

  // ----- Bộ lọc -----
  protected readonly keyword = signal('');
  protected readonly deptNo = signal<string | null>(null);
  protected readonly lowerDept = signal(false);
  protected readonly activity = signal<string | null>(null);
  protected readonly year = signal<string>(String(new Date().getFullYear()));
  protected readonly deptTreeNodes = signal<NzTreeNodeOptions[]>([]);
  protected readonly activityOptions = signal<SyCodeOption[]>([]);

  // ----- Bảng -----
  protected readonly loading = signal(false);
  protected readonly rows = signal<InfoSearchRow[]>([]);
  protected readonly quickFilter = signal('');
  protected readonly filteredRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    const [depts, activities] = await Promise.all([
      this.deptService.getAuthorizedDepartments().catch(() => []),
      this.codeService.getCodeList(ACTIVITY_PARENT).catch(() => [] as SyCodeOption[]),
    ]);
    this.deptTreeNodes.set(buildDeptTreeNodes(depts) as NzTreeNodeOptions[]);
    this.activityOptions.set(activities ?? []);
  }

  protected codeLabel(opt: SyCodeOption): string {
    return opt.codeName || opt.nameVi || opt.codeNo;
  }

  protected colTitle(col: CpsColumn): string {
    return col.titleKey ? this.i18n.t(col.titleKey, col.fallback) : col.fallback;
  }

  private timeKey(v: string | undefined): string {
    const m = /^(\d{2})\/(\d{2})\/(\d{4})\s*(\d{2})?:?(\d{2})?/.exec(v ?? '');
    return m ? `${m[3]}${m[2]}${m[1]}${m[4] ?? '00'}${m[5] ?? '00'}` : '';
  }

  async search(): Promise<void> {
    this.loading.set(true);
    try {
      const rows = await this.service.search({
        kind: 'compliance',
        keyword: this.keyword().trim() || undefined,
        deptNo: this.deptNo() || undefined,
        lowerDept: this.lowerDept() ? 'Y' : undefined,
        activity: this.activity() || undefined,
        year: this.year() || undefined,
      });
      this.rows.set(rows ?? []);
    } catch {
      this.rows.set([]);
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.loading.set(false);
    }
  }

  protected clearFilter(): void {
    this.keyword.set('');
    this.deptNo.set(null);
    this.lowerDept.set(false);
    this.activity.set(null);
    this.year.set(String(new Date().getFullYear()));
    this.quickFilter.set('');
  }

  protected exportExcel(): void {
    const list = this.filteredRows();
    if (!list.length) {
      this.message.warning(this.i18n.t('common.noData', 'Không có dữ liệu'));
      return;
    }
    const header = ['No.', ...this.columns.map((c) => this.colTitle(c))];
    const data = list.map((r, i) => [i + 1, ...this.columns.map((c) => r[c.key] ?? '')]);
    const ws = XLSX.utils.aoa_to_sheet([header, ...data]);
    ws['!cols'] = [{ wch: 6 }, ...this.columns.map((c) => ({ wch: Math.max(10, Math.round(parseInt(c.width, 10) / 7)) }))];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Compliance');
    XLSX.writeFile(wb, `ComplianceSearch_${formatDate(new Date(), 'yyyyMMddHHmm', 'en-US')}.xlsx`);
  }
}
