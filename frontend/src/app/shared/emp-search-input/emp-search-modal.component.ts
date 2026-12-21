import { Component, OnInit, booleanAttribute, inject, input, output, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzTreeNodeOptions } from 'ng-zorro-antd/core/tree';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';

import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../core/config/table-pagination.config';
import { I18nService } from '../../i18n/i18n.service';
import { buildDeptTree } from '../../pages/hrm/contract/contract-info.util';
import { EMP_OFFICE_LEFT, EMP_OFFICE_WORKING, EmpSearchInputService, EmpSearchRow } from './emp-search-input.service';
import { DeptTreeSelectComponent } from '../dept-tree-select/dept-tree-select.component';
import { QuickFilterComponent } from '../quick-filter/quick-filter.component';
import { quickFilterRows } from '../ess-list-utils';

/**
 * Popup chọn 1 nhân viên dùng chung (lọc Mã NV/Họ tên, Bộ phận, Trạng thái).
 * - Thường dùng gián tiếp qua app-emp-search-input; trang chỉ có nút "chọn nhân viên" (không có ô nhập) thì dùng trực tiếp.
 * - Trang cha bọc trong @if để mở/đóng: tạo component = mở popup, nhận (picked)/(closed) thì gỡ ra.
 */
@Component({
  selector: 'app-emp-search-modal',
  standalone: true,
  imports: [QuickFilterComponent, FormsModule, NzButtonModule, NzInputModule, NzModalModule, NzSelectModule, NzTableModule, DeptTreeSelectComponent],
  templateUrl: './emp-search-modal.component.html',
  styleUrl: './emp-search-modal.component.scss',
})
export class EmpSearchModalComponent implements OnInit {
  private readonly service = inject(EmpSearchInputService);
  private readonly message = inject(NzMessageService);
  protected readonly i18n = inject(I18nService);

  readonly initialKeyword = input<string>('');
  /** Kết quả đã tra sẵn; null = popup tự tra cứu khi mở. */
  readonly initialRows = input<EmpSearchRow[] | null>(null);
  readonly includeAdmin = input(false, { transform: booleanAttribute });
  readonly authorizedOnly = input(false, { transform: booleanAttribute });

  readonly picked = output<EmpSearchRow>();
  readonly closed = output<void>();

  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;
  protected readonly statusWorking = EMP_OFFICE_WORKING;
  protected readonly statusLeft = EMP_OFFICE_LEFT;

  protected readonly loading = signal(false);
  protected readonly popKeyword = signal('');
  protected readonly popDeptNo = signal<string | null>(null);
  protected readonly popStatus = signal<string>(EMP_OFFICE_WORKING);
  protected readonly rows = signal<EmpSearchRow[]>([]);

  /** Lọc nhanh trên dữ liệu đã tải. */
  protected readonly quickFilter = signal('');
  protected readonly filteredRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));
  protected readonly deptNodes = signal<NzTreeNodeOptions[]>([]);

  ngOnInit(): void {
    this.popKeyword.set(this.initialKeyword());
    const rows = this.initialRows();
    if (rows) {
      this.rows.set(rows);
    } else {
      void this.load(false);
    }
    void this.loadDepts();
  }

  /** Tra cứu trong popup - nếu chỉ còn 1 nhân viên thì áp dụng luôn. */
  protected popSearch(): Promise<void> {
    return this.load(true);
  }

  private async load(autoPick: boolean): Promise<void> {
    this.loading.set(true);
    try {
      const rows = await this.service.search({
        keyword: this.popKeyword(),
        deptNo: this.popDeptNo() || undefined,
        status: this.popStatus() || undefined,
        includeAdmin: this.includeAdmin(),
        authorizedOnly: this.authorizedOnly(),
      });
      if (autoPick && rows?.length === 1) {
        this.picked.emit(rows[0]);
        return;
      }
      this.rows.set(rows ?? []);
      if (!rows?.length) {
        this.message.info(this.i18n.t('empSearch.msg.notFound', 'Không tìm thấy nhân viên'));
      }
    } catch {
      this.rows.set([]);
      this.message.error(this.i18n.t('common.error', 'Lỗi'));
    } finally {
      this.loading.set(false);
    }
  }

  private async loadDepts(): Promise<void> {
    const depts = await this.service.getDepts().catch(() => []);
    this.deptNodes.set(buildDeptTree(depts));
  }
}
