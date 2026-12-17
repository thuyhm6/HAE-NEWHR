import { formatDate } from '@angular/common';
import { Component, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzTreeNodeOptions } from 'ng-zorro-antd/core/tree';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalService } from 'ng-zorro-antd/modal';
import { NzRadioModule } from 'ng-zorro-antd/radio';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule, NzTableSortFn } from 'ng-zorro-antd/table';
import { NzTreeSelectModule } from 'ng-zorro-antd/tree-select';
import * as XLSX from 'xlsx';

import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../../../core/config/table-pagination.config';
import { I18nService } from '../../../../i18n/i18n.service';
import { TabService } from '../../../../shell/tab.service';
import { EmpSearchInputComponent } from '../../../../shared/emp-search-input/emp-search-input.component';
import { buildDeptTreeNodes, quickFilterRows, sortByDate, sortByText, toDdMmYyyy } from '../../../../shared/ess-list-utils';
import { ArPersonalListService } from '../../../ess/ar-personal-list/ar-personal-list.service';
import { AttendanceExForBatchService, SyCodeOption } from '../../../ess/attendance-ex-for-batch/attendance-ex-for-batch.service';
import {
  EMP_OFFICE_PARENT,
  EMP_TYPE_PARENT,
  INFO_SEARCH_CONFIGS,
  InfoSearchColumn,
  InfoSearchConfig,
  InfoSearchExtraFilter,
  InfoSearchKind,
  MAIN_BUSINESS_PARENT,
  POST_FAMILY_PARENT,
} from './info-search.config';
import { InfoRecordModalComponent } from './info-record-modal.component';
import { INFO_RECORD_FORMS, InfoRecordKind } from './info-record.config';
import { InfoSearchFilter, InfoSearchRow, InfoSearchService } from './info-search.service';
import { RecordSelection } from './record-selection';

/**
 * Tra cứu thông tin nhân viên theo nhóm - 1 component dùng chung cho 10 trang /hrm/empinfo/*Search
 * (route data.kind, cấu hình ở info-search.config.ts). Port các JSP cùng khuôn của dự án cũ
 * (emergencyAddressSearch, familySearch, experienceSearch, educationSearch, bidSearch, gradeSearch, addressSearch,
 * recognitionSearch, punishmentSearch, retireSearch), giữ nguyên chức năng:
 * - Lọc chung: Mã NV/Họ tên, Phòng ban (+ gồm phòng ban dưới), Ngày vào làm từ~đến, Nhóm NV, Chức vụ (theo nhóm NV đã
 *   chọn, giống popup searchTanchu bản cũ), Công việc, Loại NV, Trạng thái (chọn nhiều) + bộ lọc riêng từng trang.
 * - Mở trang chưa tải dữ liệu (bản cũ FLAG=1 mới truy vấn); Tổng số dòng; Lọc nhanh + sắp xếp cột như DataTables.
 * - Bấm Họ tên mở hồ sơ nhân viên (bản cũ mở viewFamily/viewRecognition... của nhân viên - nay gộp trong viewPersonalInfo).
 * - Xuất Excel: bản cũ gọi autoExcel SQL_SEQMEAN cố định không kèm điều kiện; ở đây xuất .xlsx các dòng đang hiển thị.
 * - educationSearch / recognitionSearch / punishmentSearch: thêm Bản mẫu + Import Excel như bản cũ.
 * - Chức năng mới (bản cũ chỉ tra cứu; riêng gradeSearch / retireSearch vẫn chỉ tra cứu theo yêu cầu): Thêm mới (nút Thêm -> modal), Sửa (bấm 1 dòng -> modal), Xóa (tick dòng ->
 *   nút Xóa). Modal dùng chung app-info-record-modal (info-record.config.ts). Họ tên vẫn là link mở hồ sơ nhân viên.
 *
 * ID phần tử: tiền tố "eis-<kind>-" (eis = empinfo info-search) - có kind vì nhiều trang dùng chung component có thể
 * cùng mở ở các tab.
 */
@Component({
  selector: 'app-info-search',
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
    NzRadioModule,
    NzSelectModule,
    NzTableModule,
    NzTreeSelectModule,
  ],
  templateUrl: './info-search.component.html',
  styleUrl: './info-search.component.scss',
})
export class InfoSearchComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;

  private readonly route = inject(ActivatedRoute);
  private readonly service = inject(InfoSearchService);
  private readonly deptService = inject(ArPersonalListService);
  private readonly codeService = inject(AttendanceExForBatchService);
  private readonly tabs = inject(TabService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  protected readonly i18n = inject(I18nService);

  protected readonly cfg: InfoSearchConfig = INFO_SEARCH_CONFIGS[(this.route.snapshot.data['kind'] as InfoSearchKind) ?? 'family'];
  /** Tiền tố id phần tử HTML. */
  protected readonly p = `eis-${this.cfg.kind}`;
  /** Loại được Thêm/Sửa/Xóa; null = trang chỉ tra cứu (Chức vụ, Thôi việc). */
  protected readonly recordKind: InfoRecordKind | null =
    this.cfg.kind in INFO_RECORD_FORMS ? (this.cfg.kind as InfoRecordKind) : null;

  // ----- Bộ lọc chung -----
  protected readonly keyword = signal('');
  protected readonly deptNo = signal<string | null>(null);
  protected readonly lowerDept = signal(false);
  protected readonly startDate = signal<Date | null>(null);
  protected readonly endDate = signal<Date | null>(null);
  protected readonly postFamily = signal<string[]>([]);
  protected readonly gradeNo = signal<string[]>([]);
  protected readonly mainBusiness = signal<string[]>([]);
  protected readonly empTypeCode = signal<string[]>([]);
  protected readonly empOffice = signal<string[]>([]);

  // ----- Bộ lọc riêng -----
  protected readonly periodStart = signal<Date | null>(null);
  protected readonly periodEnd = signal<Date | null>(null);
  protected readonly typeCodes = signal<string[]>([]);
  protected readonly mainLiaisonOffice = signal('');
  protected readonly finalDegree = signal(false);
  protected readonly famName = signal('');
  protected readonly cpnyName = signal('');
  protected readonly position = signal('');
  protected readonly institutionName = signal('');
  protected readonly subject = signal('');
  protected readonly qualName = signal('');
  protected readonly qualLevel = signal('');
  protected readonly addressContent = signal('');

  // ----- Danh mục -----
  protected readonly deptTreeNodes = signal<NzTreeNodeOptions[]>([]);
  protected readonly postFamilyOptions = signal<SyCodeOption[]>([]);
  protected readonly gradeOptions = signal<SyCodeOption[]>([]);
  protected readonly mainBusinessOptions = signal<SyCodeOption[]>([]);
  protected readonly empTypeOptions = signal<SyCodeOption[]>([]);
  protected readonly empOfficeOptions = signal<SyCodeOption[]>([]);
  protected readonly typeCodeOptions = signal<SyCodeOption[]>([]);
  private readonly gradeCache = new Map<string, SyCodeOption[]>();

  // ----- Bảng -----
  protected readonly loading = signal(false);
  protected readonly importing = signal(false);
  protected readonly rows = signal<InfoSearchRow[]>([]);
  protected readonly quickFilter = signal('');
  protected readonly filteredRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));
  /** Độ rộng bảng = STT + tổng nzWidth các cột. */
  protected readonly scrollX = `${this.cfg.columns.reduce((sum, c) => sum + parseInt(c.width, 10), this.recordKind ? 100 : 60)}px`;
  // ----- Chọn dòng / Thêm / Sửa / Xóa -----
  protected readonly selection = new RecordSelection(() => this.filteredRows());
  protected readonly deleting = signal(false);
  private readonly recordModal = viewChild(InfoRecordModalComponent);

  protected readonly sortFns: NzTableSortFn<InfoSearchRow>[] = this.cfg.columns.map((c) =>
    c.type === 'date' ? sortByDate<InfoSearchRow>(c.key) : sortByText<InfoSearchRow>(c.key),
  );

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    const load = (parent: string) => this.codeService.getCodeList(parent).catch(() => [] as SyCodeOption[]);
    try {
      const [depts, postFamilies, mainBusinesses, empTypes, empOffices, typeCodes] = await Promise.all([
        this.deptService.getAuthorizedDepartments(),
        load(POST_FAMILY_PARENT),
        this.cfg.hasMainBusiness ? load(MAIN_BUSINESS_PARENT) : Promise.resolve([]),
        this.cfg.hasEmpType ? load(EMP_TYPE_PARENT) : Promise.resolve([]),
        load(EMP_OFFICE_PARENT),
        this.cfg.typeCodes ? load(this.cfg.typeCodes.parentCode) : Promise.resolve([]),
      ]);
      this.deptTreeNodes.set(buildDeptTreeNodes(depts) as NzTreeNodeOptions[]);
      this.postFamilyOptions.set(postFamilies ?? []);
      this.mainBusinessOptions.set(mainBusinesses ?? []);
      this.empTypeOptions.set(empTypes ?? []);
      this.empOfficeOptions.set(empOffices ?? []);
      this.typeCodeOptions.set(typeCodes ?? []);
    } catch {
      // Danh mục lỗi không chặn tra cứu.
    }
  }

  protected has(filter: InfoSearchExtraFilter): boolean {
    return this.cfg.extras.includes(filter);
  }

  protected codeLabel(opt: SyCodeOption): string {
    return opt.codeName || opt.nameVi || opt.codeNo;
  }

  protected colTitle(col: InfoSearchColumn): string {
    return this.i18n.t(col.titleKey, col.fallback) + (col.suffix ?? '');
  }

  protected cellText(row: InfoSearchRow, col: InfoSearchColumn): string {
    const v = row[col.key];
    // familySearch.jsp: tuổi chỉ hiện khi > 0.
    if (col.key === 'age' && !(Number(v) > 0)) return '';
    return v ?? '';
  }

  /** Chức vụ = mã con của các Nhóm NV đã chọn (bản cũ: popup searchTanchu với PARENT_CODE_NO = POST_FAMILY). */
  protected async onPostFamilyChange(values: string[]): Promise<void> {
    this.postFamily.set(values ?? []);
    const lists = await Promise.all(
      this.postFamily().map(async (pf) => {
        if (!this.gradeCache.has(pf)) {
          this.gradeCache.set(pf, await this.codeService.getCodeList(pf).catch(() => [] as SyCodeOption[]));
        }
        return this.gradeCache.get(pf) ?? [];
      }),
    );
    const options = lists.flat();
    this.gradeOptions.set(options);
    const valid = new Set(options.map((o) => o.codeNo));
    this.gradeNo.update((list) => list.filter((g) => valid.has(g)));
  }

  // ================= Tra cứu =================

  private buildFilter(): InfoSearchFilter {
    const join = (list: string[]) => (list.length ? list.join(',') : undefined);
    const text = (v: string) => v.trim() || undefined;
    const period = (d: Date | null) =>
      d ? (this.cfg.period?.monthPicker ? formatDate(d, 'MM/yyyy', 'en-US') : toDdMmYyyy(d)) : undefined;
    return {
      kind: this.cfg.kind,
      keyword: text(this.keyword()),
      deptNo: this.deptNo() || undefined,
      lowerDept: this.lowerDept() ? 'Y' : undefined,
      postFamily: join(this.postFamily()),
      gradeNo: join(this.gradeNo()),
      mainBusiness: join(this.mainBusiness()),
      empTypeCode: join(this.empTypeCode()),
      empOffice: join(this.empOffice()),
      startDate: toDdMmYyyy(this.startDate()),
      endDate: toDdMmYyyy(this.endDate()),
      periodStart: this.has('period') ? period(this.periodStart()) : undefined,
      periodEnd: this.has('period') ? period(this.periodEnd()) : undefined,
      typeCodes: this.has('typeCodes') ? join(this.typeCodes()) : undefined,
      mainLiaisonOffice: this.has('mainLiaisonOffice') && this.mainLiaisonOffice() === 'Y' ? 'Y' : undefined,
      finalDegree: this.has('finalDegree') && this.finalDegree() ? 'Y' : undefined,
      famName: text(this.famName()),
      cpnyName: text(this.cpnyName()),
      position: text(this.position()),
      institutionName: text(this.institutionName()),
      subject: text(this.subject()),
      qualName: text(this.qualName()),
      qualLevel: text(this.qualLevel()),
      addressContent: text(this.addressContent()),
    };
  }

  async search(): Promise<void> {
    this.loading.set(true);
    try {
      this.rows.set((await this.service.search(this.buildFilter())) ?? []);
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
    this.postFamily.set([]);
    this.gradeNo.set([]);
    this.gradeOptions.set([]);
    this.mainBusiness.set([]);
    this.empTypeCode.set([]);
    this.empOffice.set([]);
    this.periodStart.set(null);
    this.periodEnd.set(null);
    this.typeCodes.set([]);
    this.mainLiaisonOffice.set('');
    this.finalDegree.set(false);
    this.famName.set('');
    this.cpnyName.set('');
    this.position.set('');
    this.institutionName.set('');
    this.subject.set('');
    this.qualName.set('');
    this.qualLevel.set('');
    this.addressContent.set('');
    this.quickFilter.set('');
  }

  /** Bấm Họ tên: mở hồ sơ nhân viên (navTabNum('/hrm/empinfo/viewXxx?PERSON_ID=...') bản cũ). */
  protected openEmployee(row: InfoSearchRow): void {
    if (!row.personId) return;
    this.tabs.openTab(
      `/hrm/empinfo/viewPersonalInfo?PERSON_ID=${encodeURIComponent(row.personId)}`,
      this.i18n.t('hrm.empinfo.COOMPREHENSIVE_INTRODUCTION.Z', 'Hồ sơ nhân viên'),
      'route',
    );
  }

  // ================= Thêm / Sửa / Xóa =================

  protected openAdd(): void {
    void this.recordModal()?.openAdd();
  }

  /** Bấm vào 1 dòng: mở modal Sửa (trang chỉ tra cứu không có modal). */
  protected openEdit(row: InfoSearchRow): void {
    void this.recordModal()?.openEdit(row.recordNo);
  }

  protected async onSaved(): Promise<void> {
    await this.search();
  }

  /** Xóa các dòng đã tick. */
  protected deleteChecked(): void {
    const kind = this.recordKind;
    if (!kind) return;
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
          const res = await this.service.deleteRecords(kind, ids);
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

  // ================= Xuất Excel =================

  protected exportExcel(): void {
    const list = this.filteredRows();
    if (!list.length) {
      this.message.warning(this.i18n.t('common.noData', 'Không có dữ liệu'));
      return;
    }
    const cols = this.cfg.columns;
    const header = ['No.', ...cols.map((c) => this.colTitle(c))];
    const data = list.map((r, i) => [
      i + 1,
      ...cols.map((c) => (c.type === 'check' ? (r[c.key] === 'Y' ? 'Y' : '') : this.cellText(r, c))),
    ]);
    const ws = XLSX.utils.aoa_to_sheet([header, ...data]);
    ws['!cols'] = [{ wch: 6 }, ...cols.map((c) => ({ wch: Math.max(10, Math.round(parseInt(c.width, 10) / 7)) }))];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, this.cfg.kind);
    XLSX.writeFile(wb, `${this.cfg.kind}Search_${formatDate(new Date(), 'yyyyMMddHHmm', 'en-US')}.xlsx`);
  }

  // ================= Bản mẫu / Import =================

  protected downloadTemplate(): void {
    window.location.href = this.service.templateUrl(this.cfg.kind);
  }

  protected async onImportFile(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.xlsx')) {
      this.message.warning(this.i18n.t('common.onlyXlsx', 'Chỉ hỗ trợ file Excel định dạng .xlsx.'));
      return;
    }
    this.importing.set(true);
    try {
      const res = await this.service.importExcel(this.cfg.kind, file);
      if (res.success) {
        this.message.success(res.message || this.i18n.t('common.importSuccess', 'Import thành công!'));
        await this.search();
      } else if (res.errors?.length) {
        this.modal.warning({
          nzTitle: res.message || this.i18n.t('common.importPartialError', 'Import hoàn tất nhưng có lỗi.'),
          nzContent: res.errors.slice(0, 50).join('<br/>'),
        });
      } else {
        this.message.error(res.message || this.i18n.t('common.importError', 'Import thất bại.'));
      }
    } catch {
      this.message.error(this.i18n.t('common.importError', 'Import thất bại.'));
    } finally {
      this.importing.set(false);
    }
  }
}
