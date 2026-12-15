import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzTreeNodeOptions } from 'ng-zorro-antd/core/tree';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzFormatEmitEvent, NzTreeModule } from 'ng-zorro-antd/tree';
import { NzTreeSelectModule } from 'ng-zorro-antd/tree-select';

import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../../core/config/table-pagination.config';
import { I18nService } from '../../../i18n/i18n.service';
import { ArPersonalListService, SyCodeOption } from '../../ess/ar-personal-list/ar-personal-list.service';
import { EmployeeSearchResult, SstOtApplyService } from '../../ess/sst-ot-apply/sst-ot-apply.service';
import { buildDeptTree } from '../../hrm/contract/contract-info.util';
import { AttendanceKeeperRow, AttendanceKeeperService, KeeperDeptNode } from './attendance-keeper.service';
import { EmpSearchInputComponent } from '../../../shared/emp-search-input/emp-search-input.component';

/** Trạng thái làm việc (SY_CODE) - seach_EMP_OFFICE của JSP cũ. */
const EMP_OFFICE_PARENT_CODE = '15118';

/**
 * Người chấm công - port từ ar/attendanceSettings/viewAttendanceKeeper.jsp, addAttendanceKeeperView.jsp,
 * updateAttendanceKeeperView.jsp (dự án cũ).
 * - Tra cứu theo mã/tên, phòng ban (được phân quyền), trạng thái làm việc.
 * - Thêm/Sửa: chọn nhân viên + cây phòng ban checkbox. Giống zTree cũ (chkboxType Y:"s", N:"s"):
 *   chọn/bỏ chọn cha thì chỉ lan xuống các con, không ảnh hưởng ngược lên cha → dùng `nzCheckStrictly`
 *   và tự lan xuống con; lưu toàn bộ các phòng ban đang được tick.
 */
@Component({
  selector: 'app-attendance-keeper',
  standalone: true,
  imports: [
    EmpSearchInputComponent,
    FormsModule,
    NzButtonModule,
    NzCardModule,
    NzFormModule,
    NzGridModule,
    NzIconModule,
    NzInputModule,
    NzModalModule,
    NzSelectModule,
    NzSpinModule,
    NzTableModule,
    NzTreeModule,
    NzTreeSelectModule,
  ],
  templateUrl: './attendance-keeper.component.html',
  styleUrl: './attendance-keeper.component.scss',
})
export class AttendanceKeeperComponent implements OnInit {
  private readonly service = inject(AttendanceKeeperService);
  private readonly commonService = inject(ArPersonalListService);
  private readonly empService = inject(SstOtApplyService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  protected readonly i18n = inject(I18nService);

  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;

  // ── Bộ lọc ──────────────────────────────────────────────────────────
  protected readonly keyword = signal('');
  protected readonly deptNo = signal<string | null>(null);
  protected readonly empOffice = signal<string | null>(null);
  protected readonly searchDeptNodes = signal<NzTreeNodeOptions[]>([]);
  protected readonly empOfficeOptions = signal<SyCodeOption[]>([]);

  protected readonly loading = signal(false);
  protected readonly rows = signal<AttendanceKeeperRow[]>([]);
  protected readonly selectedId = signal<string | null>(null);

  // ── Modal Thêm/Sửa ──────────────────────────────────────────────────
  protected readonly editVisible = signal(false);
  protected readonly editMode = signal(false);
  protected readonly saving = signal(false);
  protected readonly treeLoading = signal(false);
  protected readonly formPersonId = signal<string | null>(null);
  protected readonly formEmpId = signal('');
  protected readonly formEmpName = signal('');
  protected readonly formDeptName = signal('');
  protected readonly empOptions = signal<EmployeeSearchResult[]>([]);
  protected readonly empSearching = signal(false);
  protected readonly deptTreeNodes = signal<NzTreeNodeOptions[]>([]);
  protected readonly checkedKeys = signal<string[]>([]);
  protected readonly modalTitle = computed(() =>
    this.editMode() ? this.i18n.t('common.edit', 'Sửa') : this.i18n.t('common.add', 'Thêm'),
  );

  /** deptNo → danh sách deptNo con trực tiếp (dùng để lan tick xuống con). */
  private childMap = new Map<string, string[]>();
  private empSearchSeq = 0;

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    const [depts, offices] = await Promise.all([
      this.commonService.getAuthorizedDepartments().catch(() => []),
      this.commonService.getCodeList(EMP_OFFICE_PARENT_CODE).catch(() => []),
    ]);
    this.searchDeptNodes.set(buildDeptTree(depts));
    this.empOfficeOptions.set(offices);
    await this.search();
  }

  codeLabel(opt: SyCodeOption): string {
    return opt.codeName || opt.nameVi || opt.codeNo;
  }

  async search(): Promise<void> {
    this.loading.set(true);
    try {
      this.rows.set(
        await this.service.getList({
          keyword: this.keyword().trim() || undefined,
          deptNo: this.deptNo() ?? undefined,
          empOffice: this.empOffice() ?? undefined,
        }),
      );
      if (!this.rows().some((r) => r.personId === this.selectedId())) this.selectedId.set(null);
    } catch {
      this.rows.set([]);
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.loading.set(false);
    }
  }

  // ── Thêm / Sửa ──────────────────────────────────────────────────────
  async openAdd(): Promise<void> {
    this.editMode.set(false);
    this.formPersonId.set(null);
    this.formEmpId.set('');
    this.formEmpName.set('');
    this.formDeptName.set('');
    this.empOptions.set([]);
    this.editVisible.set(true);
    await this.loadDeptTree(null);
  }

  async openEdit(personId?: string): Promise<void> {
    const target = personId ?? this.selectedId();
    const row = this.rows().find((r) => r.personId === target);
    if (!row) {
      this.message.warning(this.i18n.t('common.selectRowRequired', 'Vui lòng chọn một bản ghi!'));
      return;
    }
    this.selectedId.set(row.personId);
    this.editMode.set(true);
    this.formPersonId.set(row.personId);
    this.formEmpId.set(row.empId ?? '');
    this.formEmpName.set(row.localName ?? '');
    this.formDeptName.set(row.deptName ?? '');
    this.editVisible.set(true);
    await this.loadDeptTree(row.personId);
  }

  async onEmpSearch(kw: string): Promise<void> {
    const keyword = (kw ?? '').trim();
    if (!keyword) {
      this.empOptions.set([]);
      return;
    }
    const seq = ++this.empSearchSeq;
    this.empSearching.set(true);
    try {
      const list = await this.empService.searchEmployees(keyword);
      if (seq === this.empSearchSeq) this.empOptions.set(list);
    } catch {
      if (seq === this.empSearchSeq) this.empOptions.set([]);
    } finally {
      if (seq === this.empSearchSeq) this.empSearching.set(false);
    }
  }

  onEmpSelected(personId: string | null): void {
    const emp = this.empOptions().find((e) => e.personId === personId);
    this.formPersonId.set(personId);
    this.formEmpId.set(emp?.empId ?? '');
    this.formEmpName.set(emp?.localName ?? '');
    this.formDeptName.set(emp?.deptName ?? '');
  }

  onDeptCheck(event: NzFormatEmitEvent): void {
    const node = event.node;
    if (!node) return;
    const keys = new Set(this.checkedKeys());
    const affected = [node.key, ...this.descendants(node.key)];
    if (node.isChecked) affected.forEach((k) => keys.add(k));
    else affected.forEach((k) => keys.delete(k));
    this.checkedKeys.set([...keys]);
  }

  async save(): Promise<void> {
    const personId = this.formPersonId();
    if (!personId) {
      this.message.warning(this.i18n.t('common.requiredFields', 'Vui lòng nhập đầy đủ thông tin bắt buộc'));
      return;
    }
    const isNew = !this.editMode();
    this.saving.set(true);
    try {
      const res = await this.service.save({ personId, deptNos: this.checkedKeys(), edit: !isNew });
      const fallback = res.success ? (isNew ? 'Thêm thành công!' : 'Sửa thành công!') : 'Lưu thất bại!';
      const text = this.i18n.t(res.messageKey ?? '', fallback);
      if (res.success) {
        this.message.success(text);
        this.editVisible.set(false);
        this.selectedId.set(personId);
        await this.search();
      } else {
        this.message.error(text);
      }
    } catch {
      this.message.error(this.i18n.t(isNew ? 'alert.message.add_fail' : 'alert.message.update_fail', 'Lưu thất bại!'));
    } finally {
      this.saving.set(false);
    }
  }

  deleteSelected(): void {
    const personId = this.selectedId();
    if (!personId) {
      this.message.warning(this.i18n.t('common.selectRowRequired', 'Vui lòng chọn một bản ghi!'));
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('common.confirmDelete', 'Bạn có chắc muốn xóa không?'),
      nzOkDanger: true,
      nzOnOk: async () => {
        try {
          const res = await this.service.delete(personId);
          const text = this.i18n.t(res.messageKey ?? '', res.success ? 'Xóa thành công!' : 'Xóa thất bại!');
          if (res.success) {
            this.message.success(text);
            this.selectedId.set(null);
            await this.search();
          } else {
            this.message.error(text);
          }
        } catch {
          this.message.error(this.i18n.t('alert.message.delete_fail', 'Xóa thất bại!'));
        }
      },
    });
  }

  // ── Cây phòng ban ───────────────────────────────────────────────────
  private async loadDeptTree(personId: string | null): Promise<void> {
    this.treeLoading.set(true);
    this.deptTreeNodes.set([]);
    this.checkedKeys.set([]);
    try {
      const list = await this.service.getDeptTree(personId);
      this.deptTreeNodes.set(this.toTree(list));
      this.checkedKeys.set(list.filter((d) => Number(d.checked) === 1).map((d) => d.deptNo));
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.treeLoading.set(false);
    }
  }

  private toTree(list: KeeperDeptNode[]): NzTreeNodeOptions[] {
    const nodeMap = new Map<string, NzTreeNodeOptions>();
    this.childMap = new Map();
    list.forEach((d) => nodeMap.set(d.deptNo, { key: d.deptNo, title: d.deptName ?? d.deptNo, isLeaf: true, expanded: true }));
    const roots: NzTreeNodeOptions[] = [];
    list.forEach((d) => {
      const node = nodeMap.get(d.deptNo)!;
      const parent = d.parentDeptNo ? nodeMap.get(d.parentDeptNo) : undefined;
      if (parent && d.parentDeptNo !== d.deptNo) {
        parent.isLeaf = false;
        (parent.children ??= []).push(node);
        const kids = this.childMap.get(d.parentDeptNo!) ?? [];
        kids.push(d.deptNo);
        this.childMap.set(d.parentDeptNo!, kids);
      } else {
        roots.push(node);
      }
    });
    return roots;
  }

  private descendants(key: string): string[] {
    const result: string[] = [];
    const stack = [...(this.childMap.get(key) ?? [])];
    while (stack.length) {
      const k = stack.pop()!;
      result.push(k);
      stack.push(...(this.childMap.get(k) ?? []));
    }
    return result;
  }
}
