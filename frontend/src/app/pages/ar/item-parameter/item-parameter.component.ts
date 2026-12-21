import { Component, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzEmptyModule } from 'ng-zorro-antd/empty';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalService } from 'ng-zorro-antd/modal';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzTableModule } from 'ng-zorro-antd/table';

import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../../core/config/table-pagination.config';
import { I18nService } from '../../../i18n/i18n.service';
import { ArItemParamFormComponent } from '../ar-item-param-list/ar-item-param-form.component';
import { ArItemParamListService, ArItemParamRow, ITEM_PARAM_DATE_TYPES, ITEM_PARAM_UNITS } from '../ar-item-param-list/ar-item-param-list.service';
import { QuickFilterComponent } from '../../../shared/quick-filter/quick-filter.component';
import { quickFilterRows } from '../../../shared/ess-list-utils';

interface TreeItem {
  itemNo: string;
  itemName: string;
}

/**
 * Tham số hạng mục dạng cây - port từ ar/attendanceSettings/viewItemParameter.jsp
 * + viewItemParameterList.jsp (dự án Hanwha_HAE cũ).
 * - Trái: "Kho hạng mục chi tiết" (hạng mục đã có tham số trong công ty).
 * - Phải: tham số của hạng mục đang chọn, toolbar Thêm/Xóa/Sửa.
 * Form thêm/sửa dùng chung với viewItemParamList (ArItemParamFormComponent).
 */
@Component({
  selector: 'app-item-parameter',
  standalone: true,
  imports: [QuickFilterComponent, NzButtonModule, NzCardModule, NzEmptyModule, NzIconModule, NzSpinModule, NzTableModule, ArItemParamFormComponent],
  templateUrl: './item-parameter.component.html',
  styleUrl: './item-parameter.component.scss',
})
export class ItemParameterComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;

  private readonly service = inject(ArItemParamListService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  protected readonly i18n = inject(I18nService);
  private readonly paramForm = viewChild.required(ArItemParamFormComponent);

  protected readonly treeLoading = signal(false);
  protected readonly treeItems = signal<TreeItem[]>([]);
  protected readonly currentItem = signal<TreeItem | null>(null);

  protected readonly loading = signal(false);
  protected readonly rows = signal<ArItemParamRow[]>([]);

  /** Lọc nhanh trên dữ liệu đã tải. */
  protected readonly quickFilter = signal('');
  protected readonly filteredRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));
  protected readonly selectedNo = signal<string | null>(null);
  protected readonly formVisible = signal(false);

  protected readonly hasItem = computed(() => !!this.currentItem());

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    await this.loadTree();
  }

  private async loadTree(): Promise<void> {
    this.treeLoading.set(true);
    try {
      const params = await this.service.getList();
      const seen = new Set<string>();
      const items: TreeItem[] = [];
      for (const p of params) {
        if (p.itemNo && !seen.has(p.itemNo)) {
          seen.add(p.itemNo);
          items.push({ itemNo: p.itemNo, itemName: p.itemName || p.itemId || p.itemNo });
        }
      }
      this.treeItems.set(items);
    } catch {
      this.treeItems.set([]);
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.treeLoading.set(false);
    }
  }

  async selectItem(item: TreeItem): Promise<void> {
    this.currentItem.set(item);
    await this.loadParams();
  }

  async loadParams(): Promise<void> {
    const item = this.currentItem();
    if (!item) return;
    this.loading.set(true);
    try {
      this.rows.set(await this.service.getListByItem(item.itemNo));
      this.selectedNo.set(null);
    } catch {
      this.rows.set([]);
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.loading.set(false);
    }
  }

  protected unitLabel(unit?: string): string {
    const u = ITEM_PARAM_UNITS.find((x) => x.value === unit);
    return u ? this.i18n.t(u.key, u.fallback) : '';
  }

  protected dateTypeLabel(dateType?: string): string {
    const values = (dateType ?? '').split(',');
    return ITEM_PARAM_DATE_TYPES.filter((d) => values.includes(d.value))
      .map((d) => this.i18n.t(d.key, d.fallback))
      .join(', ');
  }

  protected groupLabel(row: ArItemParamRow): string {
    return row.groupName || this.i18n.t('ar.viewitemparameter.title.morenzu', 'Nhóm mặc định');
  }

  openAdd(): void {
    const item = this.currentItem();
    if (!item) {
      this.message.warning(this.i18n.t('ar.viewitemparameter.msg.selectItem', 'Vui lòng chọn hạng mục bên trái!'));
      return;
    }
    this.paramForm().openAdd(item);
  }

  openEdit(arParamNo: string | null = this.selectedNo()): void {
    if (!arParamNo) {
      this.message.warning(this.i18n.t('common.selectRowRequired', 'Vui lòng chọn một bản ghi!'));
      return;
    }
    this.paramForm().openEdit(arParamNo);
  }

  deleteSelected(): void {
    const arParamNo = this.selectedNo();
    if (!arParamNo) {
      this.message.warning(this.i18n.t('common.selectRowRequired', 'Vui lòng chọn một bản ghi!'));
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('common.confirmDelete', 'Bạn có chắc muốn xóa không?'),
      nzOkDanger: true,
      nzOnOk: async () => {
        try {
          const res = await this.service.delete(arParamNo);
          const text = this.i18n.t(res.messageKey ?? '', res.success ? 'Xóa thành công!' : 'Xóa thất bại!');
          if (res.success) {
            this.message.success(text);
            await this.loadParams();
          } else {
            this.message.error(text);
          }
        } catch {
          this.message.error(this.i18n.t('alert.message.delete_fail', 'Xóa thất bại!'));
        }
      },
    });
  }

  async onSaved(): Promise<void> {
    await Promise.all([this.loadParams(), this.loadTree()]);
  }
}
