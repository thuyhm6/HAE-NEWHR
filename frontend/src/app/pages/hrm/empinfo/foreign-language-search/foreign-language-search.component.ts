import { formatDate } from '@angular/common';
import { Component, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzTreeNodeOptions } from 'ng-zorro-antd/core/tree';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalService } from 'ng-zorro-antd/modal';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTreeSelectModule } from 'ng-zorro-antd/tree-select';
import * as XLSX from 'xlsx';

import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../../../core/config/table-pagination.config';
import { I18nService } from '../../../../i18n/i18n.service';
import { EmpSearchInputComponent } from '../../../../shared/emp-search-input/emp-search-input.component';
import { buildDeptTreeNodes, quickFilterRows, sortByDate, sortByText, toDdMmYyyy } from '../../../../shared/ess-list-utils';
import { ArPersonalListService } from '../../../ess/ar-personal-list/ar-personal-list.service';
import { InfoRecordModalComponent } from '../info-search/info-record-modal.component';
import { RecordSelection } from '../info-search/record-selection';
import { ESS_FILE_DOWNLOAD_URL, InfoSearchRow, InfoSearchService } from '../info-search/info-search.service';

interface FlsColumn {
  key: keyof InfoSearchRow;
  titleKey: string;
  fallback: string;
  width: string;
  date?: boolean;
  wrap?: boolean;
  file?: boolean;
}

/**
 * Tra cứu chứng chỉ ngoại ngữ /hrm/empinfo/ForeignLanguageSearch - port ForeignLanguageSearch.jsp
 * (EmpInfoCtroller#ForeignLanguageSearch) dự án cũ, giữ nguyên chức năng:
 * - Lọc: Mã NV/Họ tên, Phòng ban (+ gồm phòng ban dưới), Thời gian từ~đến (theo NGÀY TẠO bản ghi như SQL cũ).
 * - Mở trang chưa tải dữ liệu (bản cũ FLAG=1 mới truy vấn); Tổng; Lọc nhanh + sắp xếp cột như DataTables.
 * - Cột File: tải file đính kèm (bản cũ /ess/infoApplyLeave/downloadFile -> nay tải theo FILE_NO).
 * - Xuất Excel: bản cũ gọi autoExcel SQL_SEQMEAN=366 không kèm điều kiện; ở đây xuất .xlsx các dòng đang hiển thị.
 * Khác bản cũ: ô Mã NV/Họ tên bản cũ đặt name="seach_KEY" nên điều kiện KEY không bao giờ được áp dụng (lỗi) - nay lọc đúng.
 *
 * Dùng chung API của nhóm tra cứu info-search (kind = language). ID phần tử: tiền tố "fls-".
 */
@Component({
  selector: 'app-foreign-language-search',
  standalone: true,
  imports: [
    FormsModule,
    EmpSearchInputComponent,
    InfoRecordModalComponent,
    NzButtonModule,
    NzCardModule,
    NzCheckboxModule,
    NzDatePickerModule,
    NzIconModule,
    NzInputModule,
    NzTableModule,
    NzTreeSelectModule,
  ],
  templateUrl: './foreign-language-search.component.html',
})
export class ForeignLanguageSearchComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;
  protected readonly fileUrl = ESS_FILE_DOWNLOAD_URL;

  private readonly service = inject(InfoSearchService);
  private readonly deptService = inject(ArPersonalListService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  protected readonly i18n = inject(I18nService);

  /** Cột bảng theo thứ tự ForeignLanguageSearch.jsp. */
  protected readonly columns: FlsColumn[] = [
    { key: 'empId', titleKey: 'hrm.empinfo.empid', fallback: 'Mã nhân viên', width: '110px' },
    { key: 'localName', titleKey: 'inct.salesman.empName', fallback: 'Họ tên nhân viên', width: '170px' },
    { key: 'deptName', titleKey: 'hrm.empinfo.ORG_NAME_LOCAL', fallback: 'Phòng ban', width: '200px' },
    { key: 'postGradeName', titleKey: 'hrm.contract.Rank', fallback: 'Chức vụ', width: '130px' },
    { key: 'languageTypeName', titleKey: 'hrm.empinfo.LANGUAGE', fallback: 'Ngôn ngữ', width: '120px' },
    { key: 'combinedName', titleKey: 'hr.viewCompetence.title.CREDENTIALS', fallback: 'Chứng chỉ', width: '160px' },
    { key: 'issuedDate', titleKey: 'ar.viewcycle.title.kaishiri', fallback: 'Ngày bắt đầu', width: '110px', date: true },
    { key: 'expiryDate', titleKey: 'hr.viewCompetence.title.VALIDITY_DATE', fallback: 'Ngày hết hạn', width: '110px', date: true },
    { key: 'say', titleKey: 'hr.viewEvaluate.title.EV_MARK', fallback: 'Điểm số', width: '90px' },
    { key: 'remark', titleKey: 'hrm.empinfo.REMARK', fallback: 'Ghi chú', width: '200px', wrap: true },
    { key: 'fileName', titleKey: 'hr.viewBadArchives.title.FILE', fallback: 'File', width: '200px', file: true },
    { key: 'createDate', titleKey: 'ar.viewattendencekeeper.title.chuangjianriqi', fallback: 'Ngày tạo', width: '110px', date: true },
  ];
  protected readonly scrollX = `${this.columns.reduce((sum, c) => sum + parseInt(c.width, 10), 100)}px`;
  protected readonly sortFns = this.columns.map((c) =>
    c.date ? sortByDate<InfoSearchRow>(c.key) : sortByText<InfoSearchRow>(c.key),
  );

  // ----- Bộ lọc -----
  protected readonly keyword = signal('');
  protected readonly deptNo = signal<string | null>(null);
  protected readonly lowerDept = signal(false);
  protected readonly startDate = signal<Date | null>(null);
  protected readonly endDate = signal<Date | null>(null);
  protected readonly deptTreeNodes = signal<NzTreeNodeOptions[]>([]);

  // ----- Bảng -----
  protected readonly loading = signal(false);
  protected readonly rows = signal<InfoSearchRow[]>([]);
  protected readonly quickFilter = signal('');
  protected readonly filteredRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));

  // ----- Chọn dòng / Thêm / Sửa / Xóa (modal dùng chung app-info-record-modal) -----
  protected readonly selection = new RecordSelection(() => this.filteredRows());
  protected readonly deleting = signal(false);
  private readonly recordModal = viewChild.required(InfoRecordModalComponent);

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    try {
      this.deptTreeNodes.set(buildDeptTreeNodes(await this.deptService.getAuthorizedDepartments()) as NzTreeNodeOptions[]);
    } catch {
      // Danh mục lỗi không chặn tra cứu.
    }
  }

  protected colTitle(col: FlsColumn): string {
    return this.i18n.t(col.titleKey, col.fallback);
  }

  async search(): Promise<void> {
    this.loading.set(true);
    try {
      const rows = await this.service.search({
        kind: 'language',
        keyword: this.keyword().trim() || undefined,
        deptNo: this.deptNo() || undefined,
        lowerDept: this.lowerDept() ? 'Y' : undefined,
        periodStart: toDdMmYyyy(this.startDate()),
        periodEnd: toDdMmYyyy(this.endDate()),
      });
      this.rows.set(rows ?? []);
      this.selection.clear();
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
    this.startDate.set(null);
    this.endDate.set(null);
    this.quickFilter.set('');
  }

  // ================= Thêm / Sửa / Xóa =================

  protected openAdd(): void {
    void this.recordModal().openAdd();
  }

  /** Bấm vào 1 dòng: mở modal Sửa. */
  protected openEdit(row: InfoSearchRow): void {
    void this.recordModal().openEdit(row.recordNo);
  }

  protected async onSaved(): Promise<void> {
    await this.search();
  }

  /** Xóa các dòng đã tick. */
  protected deleteChecked(): void {
    const ids = this.selection.ids();
    if (!ids.length) {
      this.message.warning(this.i18n.t('eis.msg.selectToDelete', 'Vui lòng tick chọn dòng cần xóa.'));
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('common.confirmDelete', 'Bạn có chắc muốn xóa không?'),
      nzContent: `${this.i18n.t('eis.msg.selectedCount', 'Số dòng đã chọn')}: ${ids.length}`,
      nzOkDanger: true,
      nzOnOk: async () => {
        this.deleting.set(true);
        try {
          const res = await this.service.deleteRecords('language', ids);
          if (!res.success) {
            this.message.error(this.i18n.t(res.messageKey ?? 'common.deleteFailed', res.message || 'Xóa thất bại.'));
            return;
          }
          this.message.success(this.i18n.t('common.deleteSuccess', 'Xóa thành công!'));
          await this.search();
        } catch {
          this.message.error(this.i18n.t('common.deleteFailed', 'Xóa thất bại.'));
        } finally {
          this.deleting.set(false);
        }
      },
    });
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
    XLSX.utils.book_append_sheet(wb, ws, 'ForeignLanguage');
    XLSX.writeFile(wb, `ForeignLanguageSearch_${formatDate(new Date(), 'yyyyMMddHHmm', 'en-US')}.xlsx`);
  }
}
