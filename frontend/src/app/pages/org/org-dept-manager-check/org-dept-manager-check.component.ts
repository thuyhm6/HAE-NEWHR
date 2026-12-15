import { CommonModule } from '@angular/common';
import { Component, ElementRef, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzTreeNodeOptions } from 'ng-zorro-antd/core/tree';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalService } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTreeSelectModule } from 'ng-zorro-antd/tree-select';

import { I18nService } from '../../../i18n/i18n.service';
import { TabService } from '../../../shell/tab.service';
import { EmpSearchService, EmployeeSearchResult } from '../../hrm/empinfo/shared/emp-search.service';
import { OrgChangeProcessService, RESUME_CONFIRMED, ResumeOption } from '../org-change-process.service';
import { exportRowsToXlsx, printElement } from '../org-table-export.util';
import { DeptManagerCheckRow, OrgDeptManagerCheckService } from './org-dept-manager-check.service';
import { EmpSearchInputComponent } from '../../../shared/emp-search-input/emp-search-input.component';

/** Dòng đang sửa trên màn hình (giữ giá trị gốc để biết dòng nào đã đổi). */
interface EditRow extends DeptManagerCheckRow {
  vacancy: boolean;
  partTime: boolean;
  hasChildren: boolean;
  modified: boolean;
}

/**
 * Kiểm tra trưởng bộ phận (/org/orgManage/viewDeptManagerCheck) - port viewDeptManagerCheck.jsp dự án cũ:
 *  - Lọc: phiên bản, phòng ban (cây theo phiên bản), mã NV/họ tên, loại lỗi (D trùng / N chưa có / F chỉ
 *    kiêm nhiệm). Không chọn loại lỗi thì hiển thị dạng cây (treeTable) có thu/mở nhánh.
 *  - Sửa trực tiếp trên bảng: chọn trưởng bộ phận (thay lookUp tìm NV), tick Vacancy (bỏ trưởng bộ phận),
 *    tick Kiêm nhiệm; Lưu ghi toàn bộ dòng đang hiển thị như bản cũ. Phiên bản đã xác nhận thì ẩn Lưu.
 *  - In / Xuất Excel / Tiếp theo (quay về Quy trình thay đổi).
 */
@Component({
  selector: 'app-org-dept-manager-check',
  standalone: true,
  imports: [
    EmpSearchInputComponent,
    CommonModule,
    FormsModule,
    NzButtonModule,
    NzCheckboxModule,
    NzIconModule,
    NzInputModule,
    NzSelectModule,
    NzTableModule,
    NzTreeSelectModule,
  ],
  templateUrl: './org-dept-manager-check.component.html',
  styleUrl: './org-dept-manager-check.component.scss',
})
export class OrgDeptManagerCheckComponent implements OnInit {
  private readonly api = inject(OrgChangeProcessService);
  private readonly service = inject(OrgDeptManagerCheckService);
  private readonly route = inject(ActivatedRoute);
  private readonly employeeService = inject(EmpSearchService);
  private readonly tabs = inject(TabService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  protected readonly i18n = inject(I18nService);

  private readonly printArea = viewChild<ElementRef<HTMLElement>>('printArea');

  protected readonly resumeOptions = signal<ResumeOption[]>([]);
  protected readonly selectedResumeNo = signal<string | null>(null);
  protected readonly deptNodes = signal<NzTreeNodeOptions[]>([]);
  protected deptNo: string | null = null;
  protected keyword = '';
  protected errorType: string | null = null;

  protected readonly rows = signal<EditRow[]>([]);
  protected readonly loadingRows = signal(false);
  protected readonly saving = signal(false);
  /** Nhánh đang thu gọn (deptNo). */
  protected readonly collapsed = signal<Set<string>>(new Set());
  /** Chế độ cây (không lọc loại lỗi) - chụp lại tại thời điểm tìm kiếm. */
  protected readonly treeMode = signal(true);

  /** Dòng đang mở ô tìm nhân viên. */
  protected readonly editingDeptNo = signal<string | null>(null);
  protected readonly employeeOptions = signal<EmployeeSearchResult[]>([]);
  protected readonly employeeSearching = signal(false);

  protected readonly confirmed = computed(
    () => this.resumeOptions().find((r) => r.no === this.selectedResumeNo())?.activity === RESUME_CONFIRMED,
  );

  /** Ẩn các dòng có tổ tiên đang thu gọn (thay treeTable bản cũ). */
  protected readonly visibleRows = computed(() => {
    const rows = this.rows();
    if (!this.treeMode()) return rows;
    const collapsed = this.collapsed();
    const parentOf = new Map(rows.map((r) => [r.deptNo, r.parentDeptNo ?? null]));
    const hidden = (r: EditRow): boolean => {
      let p = r.parentDeptNo ?? null;
      const seen = new Set<string>();
      while (p && parentOf.has(p) && !seen.has(p)) {
        if (collapsed.has(p)) return true;
        seen.add(p);
        p = parentOf.get(p) ?? null;
      }
      return false;
    };
    return rows.filter((r) => !hidden(r));
  });

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    const queryNo = this.route.snapshot.queryParamMap.get('RESUME_NO');
    try {
      const list = (await this.api.getResumes()) ?? [];
      this.resumeOptions.set(list);
      // Mở từ Quy trình thay đổi (viewResumeProcess) thì chọn đúng phiên bản RESUME_NO được truyền sang.
      this.selectedResumeNo.set(list.find((r) => r.no === queryNo)?.no ?? list[0]?.no ?? null);
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    }
    await this.loadDepts();
    await this.loadRows();
  }

  protected resumeLabel(r: ResumeOption): string {
    return this.api.resumeLabel(r);
  }

  async onResumeChange(resumeNo: string | null): Promise<void> {
    this.selectedResumeNo.set(resumeNo);
    this.deptNo = null;
    await this.loadDepts();
    await this.loadRows();
  }

  private async loadDepts(): Promise<void> {
    try {
      this.deptNodes.set(this.api.buildDeptTree(await this.api.getResumeDepts(this.selectedResumeNo())));
    } catch {
      this.deptNodes.set([]);
    }
  }

  protected async loadRows(): Promise<void> {
    this.loadingRows.set(true);
    this.editingDeptNo.set(null);
    try {
      const list =
        (await this.service.getList({
          resumeNo: this.selectedResumeNo(),
          deptNo: this.deptNo,
          keyword: this.keyword,
          errorType: this.errorType,
        })) ?? [];
      const parents = new Set(list.map((r) => r.parentDeptNo).filter((p): p is string => !!p));
      this.treeMode.set(!this.errorType);
      this.collapsed.set(new Set());
      this.rows.set(
        list.map((r) => ({
          ...r,
          vacancy: !r.managerEmpId,
          partTime: r.isPartTime === '1',
          hasChildren: parents.has(r.deptNo),
          modified: false,
        })),
      );
    } catch {
      this.rows.set([]);
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.loadingRows.set(false);
    }
  }

  protected indentPx(row: EditRow): string {
    return `${Math.max((row.treeLevel ?? 1) - 1, 0) * 18}px`;
  }

  protected toggleCollapse(row: EditRow): void {
    const next = new Set(this.collapsed());
    if (next.has(row.deptNo)) next.delete(row.deptNo);
    else next.add(row.deptNo);
    this.collapsed.set(next);
  }

  protected isCollapsed(row: EditRow): boolean {
    return this.collapsed().has(row.deptNo);
  }

  // ==================== Sửa trên bảng ====================

  protected startEdit(row: EditRow): void {
    if (this.confirmed()) return;
    this.employeeOptions.set([]);
    this.editingDeptNo.set(row.deptNo);
  }

  protected async onEmployeeSearch(keyword: string): Promise<void> {
    const kw = (keyword || '').trim();
    if (!kw) {
      this.employeeOptions.set([]);
      return;
    }
    this.employeeSearching.set(true);
    try {
      this.employeeOptions.set((await this.employeeService.searchEmployees(kw)) ?? []);
    } catch {
      this.employeeOptions.set([]);
    } finally {
      this.employeeSearching.set(false);
    }
  }

  /** Đóng dropdown (bấm ra ngoài / Esc) thì thoát chế độ sửa - trễ 1 nhịp để ngModelChange chạy trước. */
  protected onEmpOpenChange(open: boolean): void {
    if (!open) setTimeout(() => this.editingDeptNo.set(null), 150);
  }

  /** Bản cũ (submitKeyClick_org): chọn được 1 NV thì điền mã/tên và bỏ tick Vacancy. */
  protected onEmployeeSelected(row: EditRow, personId: string | null): void {
    const found = this.employeeOptions().find((e) => e.personId === personId);
    if (found) {
      row.managerEmpId = found.personId ?? null;
      row.localName = found.localName ?? null;
      row.empId = found.empId ?? null;
      row.positionNoName = found.positionName ?? null;
      row.postGradeName = null;
      row.statusCodeName = null;
      row.vacancy = false;
      row.modified = true;
    }
    this.editingDeptNo.set(null);
    this.rows.set([...this.rows()]);
  }

  /** Bản cũ (changeVacancy): tick/bỏ tick Vacancy đều xóa trưởng bộ phận và bỏ Kiêm nhiệm. */
  protected onVacancyChange(row: EditRow, value: boolean): void {
    row.vacancy = value;
    row.managerEmpId = null;
    row.localName = null;
    row.empId = null;
    row.postGradeName = null;
    row.positionNoName = null;
    row.statusCodeName = null;
    row.partTime = false;
    row.modified = true;
    this.rows.set([...this.rows()]);
  }

  protected onPartTimeChange(row: EditRow, value: boolean): void {
    row.partTime = value;
    row.modified = true;
  }

  protected save(): void {
    const resumeNo = this.selectedResumeNo();
    const items = this.rows().map((r) => ({
      deptNo: r.deptNo,
      managerPersonId: r.managerEmpId ?? null,
      isPartTime: r.partTime ? '1' : '0',
    }));
    if (!resumeNo || !items.length) {
      this.message.info(this.i18n.t('org.title.NOTSAVE_DATA', 'Không có dữ liệu cần lưu'));
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('org.title.SAVE_CONFIRM', 'Đồng ý lưu không?'),
      nzOnOk: async () => {
        this.saving.set(true);
        try {
          const res = await this.service.save(resumeNo, items);
          if (res.success) {
            this.message.success(this.i18n.t(res.messageKey || '', 'Thành công'));
            await this.loadRows();
          } else {
            this.message.error(res.message || this.i18n.t(res.messageKey || '', 'Thất bại'));
          }
        } catch {
          this.message.error(this.i18n.t('liang.alert.message.ess.trans.operation_failure', 'Thất bại'));
        } finally {
          this.saving.set(false);
        }
      },
    });
  }

  protected vacancyText(): string {
    return this.i18n.t('org.title.Vacancy', 'Trống');
  }

  protected print(): void {
    printElement(this.printArea()?.nativeElement, this.i18n.t('org.title.OCCUPANT_CHECK', 'Kiểm tra trưởng bộ phận'));
  }

  protected exportExcel(): void {
    const t = (k: string, f: string) => this.i18n.t(k, f);
    exportRowsToXlsx(
      'kiem_tra_truong_bo_phan.xlsx',
      'KiemTraTruongBoPhan',
      [
        [
          t('org.title.dept', 'Phòng ban'),
          t('org.title.LOCAL_NAME', 'Họ tên'),
          t('org.title.Vacancy', 'Trống'),
          t('org.title.EMPID', 'Mã nhân viên'),
          t('org.title.POST_GRADE_NAME', 'Chức vụ'),
          t('org.title.POSITION_NO', 'Chức danh'),
          t('org.title.EMP_OFFICE_NAME', 'Trạng thái'),
          t('org.title.IS_PART_TIME', 'Kiêm nhiệm'),
          t('org.title.UPDATED_IP', 'Người thay đổi'),
          t('org.title.UPDATE_DATE', 'Thời gian thay đổi'),
        ],
      ],
      this.rows().map((r) => [
        `${'  '.repeat(Math.max((r.treeLevel ?? 1) - 1, 0))}${r.deptName ?? ''}`,
        r.localName || this.vacancyText(),
        r.vacancy ? 'X' : '',
        r.empId || this.vacancyText(),
        r.postGradeName,
        r.positionNoName,
        r.statusCodeName,
        r.partTime ? 'X' : '',
        r.updatedBy,
        r.updateDate,
      ]),
    );
  }

  /** Bản cũ: "Tiếp theo" quay về Quy trình thay đổi của phiên bản hiện tại. */
  protected nextStage(): void {
    const no = this.selectedResumeNo();
    const path = '/org/orgManage/viewResumeProcess' + (no ? `?RESUME_NO=${encodeURIComponent(no)}` : '');
    this.tabs.openTab(path, this.i18n.t('org.title.ADAPTATION_PROCESS', 'Quy trình thay đổi'), 'route');
  }
}
