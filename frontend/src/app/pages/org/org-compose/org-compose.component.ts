import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { NzTreeNodeOptions } from 'ng-zorro-antd/core/tree';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzFormatEmitEvent, NzTreeModule } from 'ng-zorro-antd/tree';
import { NzTreeSelectModule } from 'ng-zorro-antd/tree-select';

import { I18nService } from '../../../i18n/i18n.service';
import { TabService } from '../../../shell/tab.service';
import { AttendanceExForBatchService, SyCodeOption } from '../../ess/attendance-ex-for-batch/attendance-ex-for-batch.service';
import { EmpSearchService, EmployeeSearchResult } from '../../hrm/empinfo/shared/emp-search.service';
import {
  CodeOption,
  ComposeEmp,
  OrgChangeProcessService,
  RESUME_CONFIRMED,
  ResumeOption,
  WriteResponse,
} from '../org-change-process.service';
import { OrgDeptTreePanelComponent } from '../org-dept-tree-panel/org-dept-tree-panel.component';

/** Mã cha "Loại tổ chức" (DEPT_TYPE) - ait:SelectSyCodeByCpnyID parentNo="14013950" bản cũ. */
const DEPT_TYPE_PARENT = '14013950';
/** Loại tổ chức không hợp lệ khi lưu (org.orgManage.SELECT_ORGANIZATION_TYPE.Z). */
const DEPT_TYPE_INVALID = '80000208';
/** Đổi loại tổ chức -> tự điền cấp (ORG_LEVEL) - đúng $("#DEPT_TYPE").change() bản cũ. */
const DEPT_TYPE_LEVEL: Record<string, string> = {
  '14015635': '1',
  '14013951': '2',
  '14013952': '3',
  '14013954': '4',
  '14013953': '5',
  '14013955': '6',
  '14015496': '7',
  '14016371': '7',
};

interface ComposeForm {
  newDept: boolean;
  deptNo: string;
  parentDeptNo: string | null;
  orgNameEng: string;
  deptType: string | null;
  orgLevel: string;
  /** true = Vacancy (không có trưởng phòng). */
  vacancy: boolean;
  managerPersonId: string | null;
  managerInfo: string;
  isPartTime: boolean;
  dateCreated: Date | null;
  costCenter: string | null;
}

/**
 * Biên soạn tổ chức (/org/orgManage/viewComposeOrg) - port viewComposeOrg.jsp + viewModifyOrgInfo.jsp +
 * viewAddOrgInfo.jsp + viewModifyEmpInfo.jsp + viewModifyOrgOrderNo/Merge/Split.jsp dự án cũ:
 * - Trái: phiên bản + cây ORG_INFO của phiên bản; bấm phòng ban mở form bên phải (mặc định phòng ban gốc).
 * - Form: Thêm mới (cha = phòng ban đang chọn) / Xóa (PR_DELETE_ORG) / Lưu (kiểm tra trưởng phòng trùng ->
 *   gợi ý kiêm nhiệm), Vacancy, loại tổ chức tự điền cấp; Tiếp theo -> Kiểm tra trưởng bộ phận.
 * - Sắp xếp thứ tự / Gộp (PR_MERGE_ORG) / Tách (PR_SPLIT_ORG) phòng ban qua popup.
 * - Danh sách nhân viên + điều chuyển sang phòng ban khác.
 * Phiên bản đã xác nhận (14013947) thì ẩn mọi thao tác ghi như bản cũ.
 */
@Component({
  selector: 'app-org-compose',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NzButtonModule,
    NzCheckboxModule,
    NzDatePickerModule,
    NzIconModule,
    NzInputModule,
    NzModalModule,
    NzSelectModule,
    NzTableModule,
    NzTreeModule,
    NzTreeSelectModule,
    OrgDeptTreePanelComponent,
  ],
  templateUrl: './org-compose.component.html',
  styleUrl: './org-compose.component.scss',
})
export class OrgComposeComponent implements OnInit {
  private readonly service = inject(OrgChangeProcessService);
  private readonly codeService = inject(AttendanceExForBatchService);
  private readonly employeeService = inject(EmpSearchService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  private readonly tabs = inject(TabService);
  private readonly route = inject(ActivatedRoute);
  protected readonly i18n = inject(I18nService);

  protected readonly resumes = signal<ResumeOption[]>([]);
  protected readonly resumeNo = signal<string | null>(null);
  protected readonly confirmed = computed(
    () => this.resumes().find((r) => r.no === this.resumeNo())?.activity === RESUME_CONFIRMED,
  );

  protected readonly deptList = signal<CodeOption[]>([]);
  protected readonly treeNodes = computed(() => this.service.buildDeptTree(this.deptList()));
  protected readonly loadingTree = signal(false);
  protected readonly selectedDeptNo = signal<string | null>(null);

  protected readonly deptTypes = signal<SyCodeOption[]>([]);
  protected readonly costCenters = signal<CodeOption[]>([]);

  protected readonly form = signal<ComposeForm | null>(null);
  /** Phòng ban cha của phòng ban đang xem (dùng cho Sắp xếp thứ tự). */
  private currentParentDeptNo: string | null = null;
  protected readonly saving = signal(false);

  protected readonly employees = signal<ComposeEmp[]>([]);
  protected readonly loadingEmployees = signal(false);
  protected readonly checkedEmp = signal<Set<string>>(new Set());
  protected moveTargetDeptNo: string | null = null;

  protected readonly managerOptions = signal<EmployeeSearchResult[]>([]);
  protected readonly managerSearching = signal(false);

  // ----- Popup sắp xếp -----
  protected readonly orderVisible = signal(false);
  protected readonly orderList = signal<CodeOption[]>([]);
  protected readonly orderSelected = signal<string | null>(null);

  // ----- Popup gộp -----
  protected readonly mergeVisible = signal(false);
  protected mergeChecked: string[] = [];
  protected readonly mergeSources = signal<CodeOption[]>([]);
  protected readonly mergeSourceSelected = signal<string | null>(null);
  protected readonly mergeTarget = signal<CodeOption | null>(null);

  // ----- Popup tách -----
  protected readonly splitVisible = signal(false);
  protected splitChecked: string[] = [];
  protected readonly splitSource = signal<CodeOption | null>(null);
  protected readonly splitTargets = signal<CodeOption[]>([]);
  protected readonly splitTargetSelected = signal<string | null>(null);
  protected readonly splitSourceEmps = signal<ComposeEmp[]>([]);
  protected readonly splitTargetEmps = signal<ComposeEmp[]>([]);
  protected readonly splitSourceChecked = signal<Set<string>>(new Set());
  protected readonly splitTargetChecked = signal<Set<string>>(new Set());

  protected readonly modalTreeNodes = computed(() => this.buildCheckableTree(this.treeNodes()));

  protected readonly allEmpChecked = computed(
    () => this.employees().length > 0 && this.employees().every((e) => this.checkedEmp().has(e.personId ?? '')),
  );

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    const queryResume = this.route.snapshot.queryParamMap.get('RESUME_NO');
    try {
      const [resumes, types, costCenters] = await Promise.all([
        this.service.getResumes(),
        this.codeService.getCodeList(DEPT_TYPE_PARENT),
        this.service.getCostCenters(),
      ]);
      this.resumes.set(resumes ?? []);
      this.deptTypes.set(types ?? []);
      this.costCenters.set(costCenters ?? []);
      this.resumeNo.set(resumes?.find((r) => r.no === queryResume)?.no ?? resumes?.[0]?.no ?? null);
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    }
    await this.reloadTree();
    await this.openDept(null);
  }

  protected resumeLabel(r: ResumeOption): string {
    return this.service.resumeLabel(r);
  }

  protected codeLabel(c: SyCodeOption): string {
    return c.codeName || c.nameVi || c.codeNo;
  }

  /** Bản cũ: đổi phiên bản thì submit lại cả trang. */
  protected async onResumeChange(no: string | null): Promise<void> {
    this.resumeNo.set(no);
    await this.reloadTree();
    await this.openDept(null);
  }

  private async reloadTree(): Promise<void> {
    const no = this.resumeNo();
    if (!no) {
      this.deptList.set([]);
      return;
    }
    this.loadingTree.set(true);
    try {
      this.deptList.set((await this.service.getHistoryTree(no)) ?? []);
    } catch {
      this.deptList.set([]);
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.loadingTree.set(false);
    }
  }

  protected async onDeptClick(deptNo: string): Promise<void> {
    await this.openDept(deptNo);
  }

  /** Mở form sửa phòng ban (deptNo null = phòng ban gốc, đúng viewModifyOrgInfo?DEPTNO=). */
  private async openDept(deptNo: string | null): Promise<void> {
    const no = this.resumeNo();
    this.checkedEmp.set(new Set());
    if (!no) {
      this.form.set(null);
      this.employees.set([]);
      return;
    }
    this.loadingEmployees.set(true);
    try {
      const res = await this.service.getComposeDept(no, deptNo);
      const d = res?.dept;
      this.employees.set(res?.employees ?? []);
      if (!d) {
        this.form.set(null);
        this.selectedDeptNo.set(null);
        return;
      }
      this.selectedDeptNo.set(d.deptNo);
      this.currentParentDeptNo = d.parentDeptNo ?? null;
      const vacancy = !d.empId;
      this.form.set({
        newDept: false,
        deptNo: d.deptNo,
        parentDeptNo: d.parentDeptNo ?? null,
        orgNameEng: d.orgNameEng ?? '',
        deptType: d.deptType ?? null,
        orgLevel: d.orgLevel ?? '',
        vacancy,
        managerPersonId: vacancy ? null : (d.managerEmpId ?? null),
        managerInfo: vacancy ? '' : `${d.empId ?? ''}/${d.empTypeName ?? ''}/${d.empOfficeName ?? ''}`,
        isPartTime: d.isPartTime === '1',
        dateCreated: this.parseDate(d.dateCreated),
        costCenter: d.costCenter ?? null,
      });
      this.managerOptions.set(
        vacancy || !d.managerEmpId
          ? []
          : [{ personId: d.managerEmpId, empId: d.empId ?? '', localName: d.localName ?? '' } as EmployeeSearchResult],
      );
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.loadingEmployees.set(false);
    }
  }

  /** Thêm mới: phòng ban cha = phòng ban đang chọn, ngày tạo = hôm nay (viewAddOrgInfo). */
  protected add(): void {
    const parent = this.form()?.deptNo ?? this.selectedDeptNo();
    this.form.set({
      newDept: true,
      deptNo: '',
      parentDeptNo: parent ?? null,
      orgNameEng: '',
      deptType: null,
      orgLevel: '',
      vacancy: false,
      managerPersonId: null,
      managerInfo: '',
      isPartTime: false,
      dateCreated: new Date(),
      costCenter: null,
    });
    this.managerOptions.set([]);
    this.employees.set([]);
    this.checkedEmp.set(new Set());
  }

  protected onDeptTypeChange(f: ComposeForm, type: string | null): void {
    f.deptType = type;
    f.orgLevel = type ? (DEPT_TYPE_LEVEL[type] ?? '0') : '0';
  }

  protected setVacancy(f: ComposeForm): void {
    f.vacancy = true;
    f.managerPersonId = null;
    f.managerInfo = '';
  }

  protected async searchManager(keyword: string): Promise<void> {
    const kw = keyword?.trim();
    if (!kw || kw.length < 2) return;
    this.managerSearching.set(true);
    try {
      this.managerOptions.set((await this.employeeService.searchEmployees(kw)) ?? []);
    } catch {
      this.managerOptions.set([]);
    } finally {
      this.managerSearching.set(false);
    }
  }

  protected onManagerChange(f: ComposeForm, personId: string | null): void {
    f.managerPersonId = personId;
    f.vacancy = false;
    const e = this.managerOptions().find((o) => o.personId === personId);
    f.managerInfo = e ? `${e.empId ?? ''}/${e.deptName ?? ''}/${e.positionName ?? e.position ?? ''}` : '';
  }

  protected managerLabel(e: EmployeeSearchResult): string {
    return `${e.empId ?? ''} - ${e.localName ?? ''}`;
  }

  /** Đúng validateModifyOrgInfoCallback / viewAddOrgInfo_saveOrgInfo bản cũ. */
  protected async save(): Promise<void> {
    const f = this.form();
    const no = this.resumeNo();
    if (!f || !no) return;
    if (!f.deptType) {
      this.message.error(this.i18n.t('org.title.DEPT_TYPE_ISNOTNULL', 'Loại tổ chức không được trống'));
      return;
    }
    if (!f.deptNo.trim()) {
      this.message.warning(this.i18n.t('org.title.DEPTNAME_ISNOTNULL', 'Phòng ban không được trống'));
      return;
    }
    if (!f.orgNameEng.trim()) {
      this.message.warning(this.i18n.t('org.title.ORG_NAME_ENG', 'Tên tiếng Anh') + ': ' + this.i18n.t('common.required', 'Bắt buộc nhập'));
      return;
    }
    if (!f.newDept && f.deptType === DEPT_TYPE_INVALID) {
      this.message.warning(this.i18n.t('org.orgManage.SELECT_ORGANIZATION_TYPE.Z', 'Xin chọn loại tổ chức'));
      return;
    }
    if (!f.vacancy && !f.managerPersonId) {
      this.message.warning(this.i18n.t('org.title.EMPNAME_ISNOTNULL', 'Trưởng phòng không được trống'));
      return;
    }
    // Trưởng phòng đã giữ chức ở phòng ban khác (không kiêm nhiệm) -> hỏi chuyển thành kiêm nhiệm.
    if (!f.isPartTime && !f.vacancy && f.managerPersonId) {
      try {
        const res = await this.service.checkComposeManager(no, f.deptNo.trim(), f.managerPersonId);
        if ((res?.count ?? 0) > 0) {
          const yes = await this.confirmAsync(
            this.i18n.t(
              'org.title.EMPNAME_REPEAT',
              'Trưởng phòng này đã nhận chức tại phòng ban khác, chọn Xác nhận sửa thành kiêm nhiệm',
            ),
          );
          if (yes) f.isPartTime = true;
        }
      } catch {
        // Không kiểm tra được thì vẫn cho lưu như bản cũ (lỗi ajax không chặn).
      }
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('org.title.SAVE_CONFIRM', 'Đồng ý lưu không?'),
      nzOnOk: () => this.doSave(no, f),
    });
  }

  private async doSave(no: string, f: ComposeForm): Promise<void> {
    this.saving.set(true);
    try {
      const res = await this.service.saveComposeDept({
        resumeNo: no,
        newDept: f.newDept,
        deptNo: f.deptNo.trim(),
        parentDeptNo: f.parentDeptNo,
        orgNameEng: f.orgNameEng.trim(),
        deptType: f.deptType ?? '',
        orgLevel: f.orgLevel,
        managerPersonId: f.vacancy ? null : f.managerPersonId,
        isPartTime: f.isPartTime ? '1' : null,
        dateCreated: this.formatDate(f.dateCreated),
        costCenter: f.costCenter,
      });
      if (!this.handle(res)) return;
      await this.reloadTree();
      await this.openDept(f.deptNo.trim());
    } catch {
      this.message.error(this.i18n.t('liang.alert.message.ess.trans.operation_failure', 'Thao tác thất bại'));
    } finally {
      this.saving.set(false);
    }
  }

  protected remove(): void {
    const f = this.form();
    const no = this.resumeNo();
    if (!f || f.newDept || !no) return;
    this.modal.confirm({
      nzTitle: this.i18n.t('button.delete.sure', 'Đồng ý xóa không?'),
      nzOkDanger: true,
      nzOnOk: async () => {
        try {
          const res = await this.service.deleteComposeDept(no, f.deptNo);
          if (!this.handle(res)) return;
          await this.reloadTree();
          await this.openDept(null);
        } catch {
          this.message.error(this.i18n.t('liang.alert.message.ess.trans.operation_failure', 'Thao tác thất bại'));
        }
      },
    });
  }

  protected nextStage(): void {
    const no = this.resumeNo();
    this.tabs.openTab(
      '/org/orgManage/viewDeptManagerCheck' + (no ? `?RESUME_NO=${encodeURIComponent(no)}` : ''),
      this.i18n.t('org.title.OCCUPANT_CHECK', 'Kiểm tra trưởng bộ phận'),
      'route',
    );
  }

  // ===== Nhân viên + điều chuyển (viewModifyEmpInfo) =====

  protected isEmpChecked(personId: string | null | undefined): boolean {
    return !!personId && this.checkedEmp().has(personId);
  }

  protected toggleEmp(personId: string | null | undefined, checked: boolean): void {
    if (!personId) return;
    const next = new Set(this.checkedEmp());
    if (checked) next.add(personId);
    else next.delete(personId);
    this.checkedEmp.set(next);
  }

  protected toggleAllEmp(checked: boolean): void {
    this.checkedEmp.set(checked ? new Set(this.employees().map((e) => e.personId ?? '').filter((p) => !!p)) : new Set());
  }

  protected moveEmployees(): void {
    const no = this.resumeNo();
    const ids = [...this.checkedEmp()];
    if (!no) return;
    if (ids.length === 0) {
      this.message.error(this.i18n.t('org.title.SELECT_ROMOVE_EMP', 'Xin chọn nhân viên điều chuyển'));
      return;
    }
    if (!this.moveTargetDeptNo) {
      this.message.error(this.i18n.t('alert.trans.message.selectDept', 'Xin chọn phòng ban'));
      return;
    }
    const target = this.moveTargetDeptNo;
    this.modal.confirm({
      nzTitle: this.i18n.t('org.title.IS_REMOVE', 'Đồng ý điều chuyển không?'),
      nzOnOk: async () => {
        try {
          const res = await this.service.moveComposeEmployees({ resumeNo: no, deptNo: target, ids });
          if (!this.handle(res)) return;
          await this.openDept(this.form()?.deptNo ?? null);
        } catch {
          this.message.error(this.i18n.t('liang.alert.message.ess.trans.operation_failure', 'Thao tác thất bại'));
        }
      },
    });
  }

  // ===== Sắp xếp thứ tự (viewModifyOrgOrderNo) =====

  protected async openOrder(): Promise<void> {
    const no = this.resumeNo();
    if (!no) return;
    try {
      this.orderList.set((await this.service.getSiblingDepts(no, this.currentParentDeptNo)) ?? []);
      this.orderSelected.set(null);
      this.orderVisible.set(true);
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    }
  }

  protected moveOrder(index: number, delta: number): void {
    const list = [...this.orderList()];
    const target = index + delta;
    if (target < 0 || target >= list.length) return;
    [list[index], list[target]] = [list[target], list[index]];
    this.orderList.set(list);
  }

  protected saveOrder(): void {
    const no = this.resumeNo();
    if (!no) return;
    this.modal.confirm({
      nzTitle: this.i18n.t('org.title.SAVE_CONFIRM', 'Đồng ý lưu không?'),
      nzOnOk: async () => {
        try {
          const res = await this.service.saveDeptOrder({
            resumeNo: no,
            parentDeptNo: this.currentParentDeptNo,
            deptNos: this.orderList().map((d) => d.code),
          });
          if (!this.handle(res)) return;
          this.orderVisible.set(false);
          await this.reloadTree();
        } catch {
          this.message.error(this.i18n.t('liang.alert.message.ess.trans.operation_failure', 'Thao tác thất bại'));
        }
      },
    });
  }

  // ===== Gộp phòng ban (viewModifyOrgMerge) =====

  protected openMerge(): void {
    this.mergeChecked = [];
    this.mergeSources.set([]);
    this.mergeSourceSelected.set(null);
    this.mergeTarget.set(null);
    this.mergeVisible.set(true);
  }

  protected onMergeCheck(event: NzFormatEmitEvent): void {
    this.mergeChecked = (event.keys ?? []).map(String);
  }

  /** Bản cũ layout3: thêm các phòng ban đang tick vào danh sách gộp (bỏ trùng). */
  protected addMergeSources(): void {
    const current = this.mergeSources();
    const add = this.mergeChecked
      .filter((k) => !current.some((c) => c.code === k))
      .map((k) => this.findDept(k))
      .filter((d): d is CodeOption => !!d);
    this.mergeSources.set([...current, ...add]);
  }

  protected removeMergeSource(): void {
    const sel = this.mergeSourceSelected();
    this.mergeSources.set(this.mergeSources().filter((d) => d.code !== sel));
    this.mergeSourceSelected.set(null);
  }

  /** Bản cũ layout5: chỉ nhận 1 phòng ban đích. */
  protected setMergeTarget(): void {
    if (this.mergeTarget()) return;
    const first = this.mergeChecked.map((k) => this.findDept(k)).find((d) => !!d);
    if (first) this.mergeTarget.set(first);
  }

  protected saveMerge(): void {
    const no = this.resumeNo();
    if (!no) return;
    if (this.mergeSources().length < 2) {
      this.message.info(this.i18n.t('org.title.SELECT_TWODEPT', 'Xin chọn ít nhất 2 bộ phận muốn gộp'));
      return;
    }
    const target = this.mergeTarget();
    if (!target) {
      this.message.info(this.i18n.t('org.title.SELECT_TARGETDEPT', 'Xin chọn phòng ban mới'));
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('org.title.SAVE_CONFIRM', 'Đồng ý lưu không?'),
      nzOnOk: async () => {
        try {
          const res = await this.service.mergeDepts({
            resumeNo: no,
            deptNos: this.mergeSources().map((d) => d.code),
            deptNo: target.code,
          });
          if (!this.handle(res)) return;
          this.mergeVisible.set(false);
          await this.reloadTree();
          await this.openDept(this.form()?.deptNo ?? null);
        } catch {
          this.message.error(this.i18n.t('liang.alert.message.ess.trans.operation_failure', 'Thao tác thất bại'));
        }
      },
    });
  }

  // ===== Tách phòng ban (viewModifyOrgSplit) =====

  protected openSplit(): void {
    this.splitChecked = [];
    this.splitSource.set(null);
    this.splitTargets.set([]);
    this.splitTargetSelected.set(null);
    this.splitSourceEmps.set([]);
    this.splitTargetEmps.set([]);
    this.splitSourceChecked.set(new Set());
    this.splitTargetChecked.set(new Set());
    this.splitVisible.set(true);
  }

  protected onSplitCheck(event: NzFormatEmitEvent): void {
    this.splitChecked = (event.keys ?? []).map(String);
  }

  /** Bản cũ layout5: chọn 1 phòng ban cần tách -> TYPE=INIT, xóa danh sách phòng ban mới. */
  protected async setSplitSource(): Promise<void> {
    if (this.splitSource()) return;
    const first = this.splitChecked.map((k) => this.findDept(k)).find((d) => !!d);
    if (!first) return;
    if (!(await this.splitCall('INIT', first.code))) return;
    this.splitSource.set(first);
    this.splitTargets.set([]);
    this.splitTargetSelected.set(null);
    this.splitTargetEmps.set([]);
    await this.reloadSplitSourceEmps();
  }

  /** Bản cũ layout4: bỏ phòng ban cần tách (không gọi server). */
  protected clearSplitSource(): void {
    this.splitSource.set(null);
    this.splitSourceEmps.set([]);
    this.splitSourceChecked.set(new Set());
  }

  /** Bản cũ layout3: thêm phòng ban mới (TYPE=ADD cho từng phòng ban). */
  protected async addSplitTargets(): Promise<void> {
    const sourceCode = this.splitSource()?.code;
    for (const key of this.splitChecked) {
      if (key === sourceCode || this.splitTargets().some((t) => t.code === key)) continue;
      const dept = this.findDept(key);
      if (!dept) continue;
      if (!(await this.splitCall('ADD', dept.code))) return;
      this.splitTargets.set([...this.splitTargets(), dept]);
      await this.selectSplitTarget(dept.code);
    }
  }

  /** Bản cũ layout2: bỏ phòng ban mới đang chọn (TYPE=DELETE). */
  protected async removeSplitTarget(): Promise<void> {
    const sel = this.splitTargetSelected();
    if (!sel) return;
    if (!(await this.splitCall('DELETE', sel))) return;
    this.splitTargets.set(this.splitTargets().filter((t) => t.code !== sel));
    this.splitTargetSelected.set(null);
    this.splitTargetEmps.set([]);
    await this.reloadSplitSourceEmps();
  }

  protected async selectSplitTarget(code: string): Promise<void> {
    this.splitTargetSelected.set(code);
    this.splitTargetChecked.set(new Set());
    await this.reloadSplitTargetEmps();
  }

  protected toggleSplitEmp(which: 'source' | 'target', empId: string | null | undefined, checked: boolean): void {
    if (!empId) return;
    const sig = which === 'source' ? this.splitSourceChecked : this.splitTargetChecked;
    const next = new Set(sig());
    if (checked) next.add(empId);
    else next.delete(empId);
    sig.set(next);
  }

  /** Bản cũ layout6: chuyển NV đã tick của phòng ban cần tách sang phòng ban mới đang chọn. */
  protected async moveSplitDown(): Promise<void> {
    const ids = [...this.splitSourceChecked()];
    if (ids.length === 0) {
      this.message.info(this.i18n.t('org.title.SELECT_ROMOVE_EMP', 'Xin chọn nhân viên điều chuyển'));
      return;
    }
    const target = this.splitTargetSelected();
    if (!target) {
      this.message.info(this.i18n.t('org.title.SELECT_TARGETDEPT', 'Xin chọn phòng ban mới'));
      return;
    }
    if (!(await this.splitCall('MOVE', target, ids))) return;
    await this.reloadSplitSourceEmps();
    await this.reloadSplitTargetEmps();
  }

  /** Bản cũ layout7: trả NV đã tick của phòng ban mới về phòng ban cần tách. */
  protected async moveSplitUp(): Promise<void> {
    const ids = [...this.splitTargetChecked()];
    const source = this.splitSource()?.code;
    if (ids.length === 0 || !source) return;
    if (!(await this.splitCall('MOVE', source, ids))) return;
    await this.reloadSplitSourceEmps();
    await this.reloadSplitTargetEmps();
  }

  protected saveSplit(): void {
    const no = this.resumeNo();
    if (!no) return;
    if (this.splitTargets().length < 1) {
      this.message.info(this.i18n.t('org.title.SELECT_LEASTONE_DEPT', 'Xin chọn ít nhất 1 phòng ban mới'));
      return;
    }
    const source = this.splitSource();
    if (!source) {
      this.message.info(this.i18n.t('org.title.SELECT_ONEDEPT_SPLIT', 'Xin chọn phòng ban muốn tách'));
      return;
    }
    if (this.splitSourceEmps().length > 0) {
      this.message.info(
        this.i18n.t('org.title.NOTSAVE_EXISTEMP', 'Không thể lưu do vẫn tồn tại nhân viên ở phòng ban bị tách'),
      );
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('org.title.SAVE_CONFIRM', 'Đồng ý lưu không?'),
      nzOnOk: async () => {
        try {
          const res = await this.service.splitDept({
            resumeNo: no,
            type: 'SAVE',
            deptNo: source.code,
            newDeptNo: this.splitTargetSelected(),
          });
          if (!this.handle(res)) return;
          this.splitVisible.set(false);
          await this.reloadTree();
          await this.openDept(this.form()?.deptNo ?? null);
        } catch {
          this.message.error(this.i18n.t('liang.alert.message.ess.trans.operation_failure', 'Thao tác thất bại'));
        }
      },
    });
  }

  private async splitCall(type: 'INIT' | 'ADD' | 'DELETE' | 'MOVE', deptNo: string, ids?: string[]): Promise<boolean> {
    const no = this.resumeNo();
    if (!no) return false;
    try {
      const res = await this.service.splitDept({ resumeNo: no, type, deptNo, ids });
      if (!res?.success) {
        this.showError(res);
        return false;
      }
      return true;
    } catch {
      this.message.error(this.i18n.t('liang.alert.message.ess.trans.operation_failure', 'Thao tác thất bại'));
      return false;
    }
  }

  private async reloadSplitSourceEmps(): Promise<void> {
    const no = this.resumeNo();
    const source = this.splitSource()?.code ?? null;
    this.splitSourceChecked.set(new Set());
    this.splitSourceEmps.set(no && source ? ((await this.service.getSplitTemp(no, source)) ?? []) : []);
  }

  private async reloadSplitTargetEmps(): Promise<void> {
    const no = this.resumeNo();
    const target = this.splitTargetSelected();
    this.splitTargetChecked.set(new Set());
    this.splitTargetEmps.set(no && target ? ((await this.service.getSplitTemp(no, target)) ?? []) : []);
  }

  // ===== Tiện ích =====

  private findDept(code: string): CodeOption | undefined {
    return this.deptList().find((d) => d.code === code);
  }

  /** Bản sao cây cho popup có checkbox, mở sẵn cấp 1. */
  private buildCheckableTree(nodes: NzTreeNodeOptions[]): NzTreeNodeOptions[] {
    const clone = (list: NzTreeNodeOptions[], depth: number): NzTreeNodeOptions[] =>
      list.map((n) => ({
        ...n,
        checkable: true,
        expanded: depth === 0,
        children: n.children ? clone(n.children, depth + 1) : undefined,
      }));
    return clone(nodes, 0);
  }

  private handle(res: WriteResponse | null | undefined): boolean {
    if (res?.success) {
      this.message.success(this.i18n.t(res.messageKey ?? '', 'Thao tác thành công'));
      return true;
    }
    this.showError(res);
    return false;
  }

  private showError(res: WriteResponse | null | undefined): void {
    if (res?.errorKey) {
      this.message.error(this.i18n.t(res.errorKey, res.message ?? ''));
    } else if (res?.message) {
      this.message.error(res.message);
    } else {
      this.message.error(
        this.i18n.t(res?.messageKey ?? 'liang.alert.message.ess.trans.operation_failure', 'Thao tác thất bại'),
      );
    }
  }

  private confirmAsync(title: string): Promise<boolean> {
    return new Promise((resolve) => {
      this.modal.confirm({
        nzTitle: title,
        nzOnOk: () => resolve(true),
        nzOnCancel: () => resolve(false),
      });
    });
  }

  private parseDate(value: string | null | undefined): Date | null {
    if (!value) return null;
    const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(value.trim());
    return m ? new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1])) : null;
  }

  private formatDate(d: Date | null): string | null {
    if (!d) return null;
    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
  }
}
