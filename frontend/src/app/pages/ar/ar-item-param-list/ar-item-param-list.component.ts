import { Component, OnInit, inject, signal, viewChild, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzTableModule } from 'ng-zorro-antd/table';

import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../../core/config/table-pagination.config';
import { I18nService } from '../../../i18n/i18n.service';
import { ArItemParamFormComponent } from './ar-item-param-form.component';
import { ArItemParamListService, ArItemParamRow, ITEM_PARAM_UNITS } from './ar-item-param-list.service';
import { QuickFilterComponent } from '../../../shared/quick-filter/quick-filter.component';
import { quickFilterRows } from '../../../shared/ess-list-utils';

/**
 * Tham số hạng mục chấm công theo công ty - port từ
 * ar/attendanceSettings/viewItemParamList.jsp (dự án Hanwha_HAE cũ).
 * - Tra cứu theo tên hạng mục; toolbar Thêm/Sửa (bản cũ không có Xóa).
 * - Cột "Chính sách nhân sự" mở popup xem nội dung (viewParamHrPolicy.jsp).
 */
@Component({
  selector: 'app-ar-item-param-list',
  standalone: true,
  imports: [
    QuickFilterComponent,
    FormsModule,
    NzButtonModule,
    NzCardModule,
    NzFormModule,
    NzIconModule,
    NzInputModule,
    NzModalModule,
    NzTableModule,
    ArItemParamFormComponent,
  ],
  templateUrl: './ar-item-param-list.component.html',
  styleUrl: './ar-item-param-list.component.scss',
})
export class ArItemParamListComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;

  private readonly service = inject(ArItemParamListService);
  private readonly message = inject(NzMessageService);
  protected readonly i18n = inject(I18nService);
  private readonly paramForm = viewChild.required(ArItemParamFormComponent);

  protected readonly itemName = signal('');
  protected readonly loading = signal(false);
  protected readonly rows = signal<ArItemParamRow[]>([]);

  /** Lọc nhanh trên dữ liệu đã tải. */
  protected readonly quickFilter = signal('');
  protected readonly filteredRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));
  protected readonly selectedNo = signal<string | null>(null);
  protected readonly formVisible = signal(false);
  protected readonly policyRow = signal<ArItemParamRow | null>(null);

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    await this.search();
  }

  async search(): Promise<void> {
    this.loading.set(true);
    try {
      this.rows.set(await this.service.getList(this.itemName().trim() || undefined));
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

  openAdd(): void {
    this.paramForm().openAdd();
  }

  openEdit(arParamNo: string | null = this.selectedNo()): void {
    if (!arParamNo) {
      this.message.warning(this.i18n.t('common.selectRowRequired', 'Vui lòng chọn một bản ghi!'));
      return;
    }
    this.paramForm().openEdit(arParamNo);
  }
}
