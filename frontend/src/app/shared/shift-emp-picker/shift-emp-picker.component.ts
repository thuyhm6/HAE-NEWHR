import { CommonModule, formatDate } from '@angular/common';
import { Component, computed, effect, inject, input, model, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzTreeNodeOptions } from 'ng-zorro-antd/core/tree';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzTableModule } from 'ng-zorro-antd/table';

import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../core/config/table-pagination.config';
import { I18nService } from '../../i18n/i18n.service';
import { buildDeptTree } from '../../pages/hrm/contract/contract-info.util';
import { ArPersonalListService } from '../../pages/ess/ar-personal-list/ar-personal-list.service';
import { ShiftEmpPickerService, ShiftEmpRow } from './shift-emp-picker.service';
import { DeptTreeSelectComponent } from '../dept-tree-select/dept-tree-select.component';
import { QuickFilterComponent } from '../quick-filter/quick-filter.component';
import { quickFilterRows } from '../ess-list-utils';

/**
 * Popup chọn nhân viên - port ar/attendanceMintenance/viewShiftEmpList.jsp (supervisor=1) dự án cũ.
 * Bộ lọc: từ khóa, phòng ban, gồm NV thôi việc (+ khoảng ngày thôi việc). Bảng có checkbox, nút "Lựa chọn"
 * trả danh sách đã chọn. multiple = false: chỉ chọn 1 người (tra cứu lịch cá nhân 1 nhân viên).
 */
@Component({
  selector: 'app-shift-emp-picker',
  standalone: true,
  imports: [
    QuickFilterComponent,
    CommonModule,
    FormsModule,
    NzButtonModule,
    NzCheckboxModule,
    NzDatePickerModule,
    NzInputModule,
    NzModalModule,
    NzTableModule,
    DeptTreeSelectComponent,
  ],
  templateUrl: './shift-emp-picker.component.html',
  styleUrl: './shift-emp-picker.component.scss',
})
export class ShiftEmpPickerComponent {
  private readonly service = inject(ShiftEmpPickerService);
  private readonly deptService = inject(ArPersonalListService);
  private readonly message = inject(NzMessageService);
  protected readonly i18n = inject(I18nService);

  /** Hiện / ẩn popup (two-way binding: [(visible)]). */
  readonly visible = model(false);
  /** true = chọn nhiều người (mặc định), false = chọn 1 người. */
  readonly multiple = input(true);
  /** Trả về danh sách nhân viên đã chọn khi bấm "Lựa chọn". */
  readonly picked = output<ShiftEmpRow[]>();

  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;

  protected readonly keyword = signal('');
  protected readonly deptNo = signal<string | null>(null);
  protected readonly includeLeft = signal(false);
  protected readonly leftFromDate = signal<Date | null>(null);
  protected readonly leftEndDate = signal<Date | null>(null);

  protected readonly deptTreeNodes = signal<NzTreeNodeOptions[]>([]);
  protected readonly rows = signal<ShiftEmpRow[]>([]);

  /** Lọc nhanh trên dữ liệu đã tải. */
  protected readonly quickFilter = signal('');
  protected readonly filteredRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));
  protected readonly loading = signal(false);
  protected readonly checkedIds = signal<Set<string>>(new Set());

  protected readonly allChecked = computed(() => {
    const rows = this.filteredRows();
    return rows.length > 0 && rows.every((r) => this.checkedIds().has(r.personId));
  });
  protected readonly indeterminate = computed(() => {
    const count = this.filteredRows().filter((r) => this.checkedIds().has(r.personId)).length;
    return count > 0 && count < this.filteredRows().length;
  });

  private deptLoaded = false;

  constructor() {
    // Mỗi lần mở popup: nạp cây phòng ban (1 lần) và bỏ chọn cũ - bản cũ mở popup mới hoàn toàn.
    effect(() => {
      if (this.visible()) {
        this.checkedIds.set(new Set());
        void this.loadDepts();
      }
    });
  }

  private async loadDepts(): Promise<void> {
    if (this.deptLoaded) {
      return;
    }
    this.deptLoaded = true;
    const depts = await this.deptService.getAuthorizedDepartments().catch(() => []);
    this.deptTreeNodes.set(buildDeptTree(depts));
  }

  private toApiDate(value: Date | null): string | undefined {
    return value ? formatDate(value, 'dd/MM/yyyy', 'en-US') : undefined;
  }

  protected async search(): Promise<void> {
    this.loading.set(true);
    try {
      const includeLeft = this.includeLeft();
      const rows = await this.service.getEmployees({
        keyword: this.keyword().trim() || undefined,
        deptNo: this.deptNo() || undefined,
        includeLeft: includeLeft ? 'true' : undefined,
        leftFromDate: includeLeft ? this.toApiDate(this.leftFromDate()) : undefined,
        leftEndDate: includeLeft ? this.toApiDate(this.leftEndDate()) : undefined,
      });
      this.rows.set(rows ?? []);
    } catch {
      this.rows.set([]);
      this.message.error(this.i18n.t('common.error', 'Lỗi'));
    } finally {
      this.loading.set(false);
    }
  }

  protected onIncludeLeftChange(value: boolean): void {
    this.includeLeft.set(value);
    if (!value) {
      this.leftFromDate.set(null);
      this.leftEndDate.set(null);
    }
  }

  protected isChecked(row: ShiftEmpRow): boolean {
    return this.checkedIds().has(row.personId);
  }

  protected toggleRow(row: ShiftEmpRow, checked: boolean): void {
    const next = this.multiple() ? new Set(this.checkedIds()) : new Set<string>();
    if (checked) {
      next.add(row.personId);
    } else {
      next.delete(row.personId);
    }
    this.checkedIds.set(next);
  }

  protected toggleAll(checked: boolean): void {
    this.checkedIds.set(checked ? new Set(this.filteredRows().map((r) => r.personId)) : new Set());
  }

  /** "Lựa chọn" - trả người đã chọn và đóng popup. */
  protected chooseBack(): void {
    const chosen = this.rows().filter((r) => this.checkedIds().has(r.personId));
    if (!chosen.length) {
      this.message.warning(this.i18n.t('ar.alert.message.addempshift.chooseperson', 'Lựa chọn nhân viên'));
      return;
    }
    this.picked.emit(chosen);
    this.visible.set(false);
  }

  /** Bấm đúp 1 dòng = chọn nhanh 1 người (tiện cho chế độ chọn 1 người). */
  protected pickOne(row: ShiftEmpRow): void {
    this.picked.emit([row]);
    this.visible.set(false);
  }

  protected close(): void {
    this.visible.set(false);
  }
}
