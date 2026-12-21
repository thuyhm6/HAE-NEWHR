import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzTreeNodeOptions } from 'ng-zorro-antd/core/tree';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import * as XLSX from 'xlsx';

import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../../../core/config/table-pagination.config';
import { I18nService } from '../../../../i18n/i18n.service';
import { RecruitCodeService, SyCodeOption } from '../shared/recruit-code.service';
import { formatDdMmYyyy, monthsAgo } from '../shared/recruit-date.util';
import { ExperienceListService, ExperienceRow } from './experience-list.service';
import { EmpSearchInputComponent } from '../../../../shared/emp-search-input/emp-search-input.component';
import { EmpSearchRow } from '../../../../shared/emp-search-input/emp-search-input.service';
import { DeptTreeSelectComponent } from '../../../../shared/dept-tree-select/dept-tree-select.component';
import { QuickFilterComponent } from '../../../../shared/quick-filter/quick-filter.component';
import { quickFilterRows } from '../../../../shared/ess-list-utils';

/** Mã cha SY_CODE - giữ nguyên parentNo ở viewExperienceList.jsp cũ. */
const TRANS_CODE_PARENT = '14013956';
const POST_FAMILY_PARENT = '14015812';
const EMP_TYPE_PARENT = '13864';
const EMP_OFFICE_PARENT = '15118';
/** Trạng thái "Đang làm việc" - mặc định khi mở trang (EMP_OFFICE_Multi='15119' ở controller cũ). */
const EMP_OFFICE_DEFAULT = '15119';

/**
 * Tra cứu quyết định (/hrm/recruitManage/viewExperienceList) - port từ
 * WEB-INF/view/hrm/recruitManage/viewExperienceList.jsp dự án cũ.
 * - Mặc định khi mở trang giống nhánh firstFlag của controller cũ: Thời gian & Ngày vào làm = 3
 *   tháng gần nhất, Trạng thái = Đang làm việc.
 * - Ô "Mã nhân viên/Họ tên" + nút kính lúp: bản cũ mở popup viewEmpInfoListTanchu chọn 1 nhân viên
 *   (lọc theo PERSON_ID, hiển thị Tên / Mã / Chức vụ / Trạng thái) - bản mới dùng nz-modal tra cứu.
 * - "Lý do" (sonFlag=1 ở JSP cũ) là mã con của từng "Quyết định" - danh sách lấy theo các quyết định
 *   đang chọn (không chọn thì lấy của tất cả).
 * - Xuất Excel: bản cũ gọi /disc/autoExcel/exportLOtImportExcel?SQL_SEQMEAN=151 (chưa port) - xuất
 *   phía client (.xlsx) theo đúng bộ lọc và các cột đang hiển thị.
 */
@Component({
  selector: 'app-experience-list',
  standalone: true,
  imports: [
    QuickFilterComponent,
    EmpSearchInputComponent,
    CommonModule,
    FormsModule,
    NzButtonModule,
    NzDatePickerModule,
    NzIconModule,
    NzSelectModule,
    NzTableModule,
    DeptTreeSelectComponent,
  ],
  templateUrl: './experience-list.component.html',
  styleUrl: './experience-list.component.scss',
})
export class ExperienceListComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;

  private readonly service = inject(ExperienceListService);
  private readonly codeService = inject(RecruitCodeService);
  private readonly message = inject(NzMessageService);
  protected readonly i18n = inject(I18nService);

  // ── Nhân viên (ô Mã nhân viên/Họ tên) ──
  protected readonly keyword = signal('');
  protected readonly selectedEmp = signal<EmpSearchRow | null>(null);
  private readonly empInput = viewChild(EmpSearchInputComponent);

  // ── Bộ lọc ──
  protected readonly startDate = signal<Date | null>(monthsAgo(3));
  protected readonly endDate = signal<Date | null>(new Date());
  protected readonly transCodes = signal<string[]>([]);
  protected readonly transReasons = signal<string[]>([]);
  protected readonly deptNo = signal<string | null>(null);
  protected readonly postFamilies = signal<string[]>([]);
  protected readonly empTypeCodes = signal<string[]>([]);
  protected readonly empOffices = signal<string[]>([EMP_OFFICE_DEFAULT]);
  protected readonly startDateJoin = signal<Date | null>(monthsAgo(3));
  protected readonly endDateJoin = signal<Date | null>(new Date());

  // ── Danh mục ──
  protected readonly deptTreeNodes = signal<NzTreeNodeOptions[]>([]);
  protected readonly transCodeOptions = signal<SyCodeOption[]>([]);
  protected readonly postFamilyOptions = signal<SyCodeOption[]>([]);
  protected readonly empTypeOptions = signal<SyCodeOption[]>([]);
  protected readonly empOfficeOptions = signal<SyCodeOption[]>([]);
  /** Lý do theo từng quyết định (key = mã quyết định). */
  private readonly reasonsByTransCode = signal<Map<string, SyCodeOption[]>>(new Map());

  protected readonly transReasonOptions = computed<SyCodeOption[]>(() => {
    const map = this.reasonsByTransCode();
    const selected = this.transCodes();
    const codes = selected.length ? selected : Array.from(map.keys());
    const seen = new Set<string>();
    const result: SyCodeOption[] = [];
    codes.forEach((c) =>
      (map.get(c) ?? []).forEach((opt) => {
        if (!seen.has(opt.codeNo)) {
          seen.add(opt.codeNo);
          result.push(opt);
        }
      }),
    );
    return result;
  });

  protected readonly rows = signal<ExperienceRow[]>([]);

  /** Lọc nhanh trên dữ liệu đã tải. */
  protected readonly quickFilter = signal('');
  protected readonly filteredRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));
  protected readonly loading = signal(false);

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    try {
      const [depts, transCodes, postFamilies, empTypes, empOffices] = await Promise.all([
        this.codeService.getAuthorizedDepartments(),
        this.codeService.getCodeList(TRANS_CODE_PARENT),
        this.codeService.getCodeList(POST_FAMILY_PARENT),
        this.codeService.getCodeList(EMP_TYPE_PARENT),
        this.codeService.getCodeList(EMP_OFFICE_PARENT),
      ]);
      this.deptTreeNodes.set(this.codeService.buildDeptTree(depts) as NzTreeNodeOptions[]);
      this.transCodeOptions.set(transCodes);
      this.postFamilyOptions.set(postFamilies);
      this.empTypeOptions.set(empTypes);
      this.empOfficeOptions.set(empOffices);
      this.loadTransReasons(transCodes);
    } catch {
      // bỏ qua - danh mục trống không chặn chức năng tìm kiếm
    }
    await this.search();
  }

  /** Nạp mã "Lý do" (con của từng "Quyết định") - chạy nền, không chặn lần tìm kiếm đầu. */
  private async loadTransReasons(transCodes: SyCodeOption[]): Promise<void> {
    const entries = await Promise.all(
      transCodes.map(async (tc) => {
        try {
          return [tc.codeNo, await this.codeService.getCodeList(tc.codeNo)] as const;
        } catch {
          return [tc.codeNo, [] as SyCodeOption[]] as const;
        }
      }),
    );
    this.reasonsByTransCode.set(new Map(entries.map(([k, v]) => [k, v])));
  }

  protected codeLabel(opt: SyCodeOption): string {
    return opt.codeName || opt.nameVi || opt.codeNo;
  }

  onTransCodesChange(values: string[]): void {
    this.transCodes.set(values ?? []);
    // Bỏ các lý do không còn thuộc quyết định đang chọn.
    const allowed = new Set(this.transReasonOptions().map((o) => o.codeNo));
    this.transReasons.update((list) => list.filter((c) => allowed.has(c)));
  }

  // ── Tra cứu nhân viên ──

  /** Sửa ô từ khoá sau khi đã chọn nhân viên thì bỏ chọn (lọc lại theo từ khoá như bản cũ). */
  onKeywordChange(value: string): void {
    this.keyword.set(value);
    const emp = this.selectedEmp();
    if (emp && value !== emp.empId) this.selectedEmp.set(null);
  }

  /** Enter trong ô từ khoá: giống bản cũ - mở popup tra cứu nhân viên. */
  async onKeywordEnter(): Promise<void> {
    await this.empInput()?.find();
  }

  async pickEmployee(emp: EmpSearchRow): Promise<void> {
    this.selectedEmp.set(emp);
    this.keyword.set(emp.empId);
    await this.search();
  }

  async clearEmployee(): Promise<void> {
    this.selectedEmp.set(null);
    this.keyword.set('');
    await this.search();
  }

  // ── Tìm kiếm ──

  async search(): Promise<void> {
    this.loading.set(true);
    try {
      const list = await this.service.getList({
        personId: this.selectedEmp()?.personId ?? null,
        keyword: this.keyword().trim(),
        startDate: formatDdMmYyyy(this.startDate()),
        endDate: formatDdMmYyyy(this.endDate()),
        transCodes: this.transCodes(),
        transReasons: this.transReasons(),
        deptNo: this.deptNo(),
        postFamilies: this.postFamilies(),
        empTypeCodes: this.empTypeCodes(),
        empOffices: this.empOffices(),
        startDateJoin: formatDdMmYyyy(this.startDateJoin()),
        endDateJoin: formatDdMmYyyy(this.endDateJoin()),
      });
      this.rows.set(list || []);
    } catch {
      this.rows.set([]);
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.loading.set(false);
    }
  }

  exportExcel(): void {
    const rows = this.rows();
    if (!rows.length) {
      this.message.warning(this.i18n.t('common.noData', 'Không có dữ liệu'));
      return;
    }
    const header = [
      'No.',
      this.i18n.t('hrm.empinfo.starter_START_DATE', 'Thời gian'),
      this.i18n.t('org.title.EXPERIENCE_TYPE_NAME', 'Quyết định'),
      this.i18n.t('hrm.empinfo.TRANS_REASON', 'Lý do'),
      this.i18n.t('hrm.empinfo.name', 'Họ tên'),
      this.i18n.t('hrm.empinfo.empid', 'Mã nhân viên'),
      this.i18n.t('hrm.empinfo.ORG_NAME_LOCAL', 'Phòng ban'),
      this.i18n.t('hrm.empinfo.EMP_TYPE_CODE_NAME', 'Loại nhân viên'),
      this.i18n.t('hrm.contract.Rank', 'Chức vụ'),
      this.i18n.t('hrm.empinfo.MAIN_BUSINESS_NAME', 'Công việc'),
      this.i18n.t('ar.viewarcardrecord.title.beizhu', 'Ghi chú'),
    ];
    const data = rows.map((r, i) => [
      i + 1,
      r.startDate ?? '',
      r.transCodeName ?? '',
      r.transResourceName ?? '',
      r.localName ?? '',
      r.empId ?? '',
      r.deptName ?? '',
      r.empTypeCodeName ?? '',
      r.postGradeNoName ?? '',
      r.mainBusinessName ?? '',
      r.remark ?? '',
    ]);
    const ws = XLSX.utils.aoa_to_sheet([header, ...data]);
    ws['!cols'] = [6, 12, 22, 22, 24, 14, 30, 18, 16, 22, 40].map((wch) => ({ wch }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Experience');
    XLSX.writeFile(wb, `Experience_${formatDdMmYyyy(new Date()).replace(/\//g, '')}.xlsx`);
  }
}
