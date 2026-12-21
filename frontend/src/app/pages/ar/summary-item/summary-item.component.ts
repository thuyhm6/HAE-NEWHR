import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzTableModule } from 'ng-zorro-antd/table';

import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../../core/config/table-pagination.config';
import { I18nService } from '../../../i18n/i18n.service';
import { SyLanguageNamesComponent } from '../../../shared/sy-language-names/sy-language-names.component';
import { SyLanguageName, SyLanguageNamesService } from '../../../shared/sy-language-names/sy-language-names.service';
import { SummaryItemRow, SummaryItemService } from './summary-item.service';
import { QuickFilterComponent } from '../../../shared/quick-filter/quick-filter.component';
import { quickFilterRows } from '../../../shared/ess-list-utils';

/**
 * Hạng mục tổng hợp - port từ ar/attendanceSettings/viewSummaryItem.jsp, addSummaryItemView.jsp,
 * updateSummaryItemView.jsp (dự án cũ): tìm theo tên, bảng ID/Tên, Thêm/Sửa (ID + tên đa ngôn ngữ), Xóa (xóa mềm).
 */
@Component({
  selector: 'app-summary-item',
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
    NzSpinModule,
    NzTableModule,
    SyLanguageNamesComponent,
  ],
  templateUrl: './summary-item.component.html',
  styleUrl: './summary-item.component.scss',
})
export class SummaryItemComponent implements OnInit {
  private readonly service = inject(SummaryItemService);
  private readonly languageService = inject(SyLanguageNamesService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  protected readonly i18n = inject(I18nService);

  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;

  protected readonly itemName = signal('');
  protected readonly loading = signal(false);
  protected readonly rows = signal<SummaryItemRow[]>([]);

  /** Lọc nhanh trên dữ liệu đã tải. */
  protected readonly quickFilter = signal('');
  protected readonly filteredRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));
  protected readonly selectedNo = signal<string | null>(null);

  protected readonly editVisible = signal(false);
  protected readonly editLoading = signal(false);
  protected readonly saving = signal(false);
  protected readonly formItemNo = signal<string | null>(null);
  protected readonly formStaItemId = signal('');
  protected readonly formNames = signal<SyLanguageName[]>([]);
  protected readonly modalTitle = computed(() =>
    this.formItemNo() ? this.i18n.t('common.edit', 'Sửa') : this.i18n.t('common.add', 'Thêm'),
  );

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    await this.search();
  }

  async search(): Promise<void> {
    this.loading.set(true);
    try {
      this.rows.set(await this.service.getList(this.itemName().trim()));
      if (!this.rows().some((r) => r.itemNo === this.selectedNo())) this.selectedNo.set(null);
    } catch {
      this.rows.set([]);
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.loading.set(false);
    }
  }

  async openAdd(): Promise<void> {
    this.editLoading.set(true);
    try {
      this.formNames.set(await this.languageService.getLanguageNames());
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
      return;
    } finally {
      this.editLoading.set(false);
    }
    this.formItemNo.set(null);
    this.formStaItemId.set('');
    this.editVisible.set(true);
  }

  async openEdit(itemNo?: string): Promise<void> {
    const target = itemNo ?? this.selectedNo();
    if (!target) {
      this.message.warning(this.i18n.t('common.selectRowRequired', 'Vui lòng chọn một bản ghi!'));
      return;
    }
    this.selectedNo.set(target);
    this.editLoading.set(true);
    try {
      const d = await this.service.getDetail(target);
      this.formItemNo.set(d.itemNo);
      this.formStaItemId.set(d.staItemId ?? '');
      this.formNames.set(d.names ?? []);
      this.editVisible.set(true);
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.editLoading.set(false);
    }
  }

  async save(): Promise<void> {
    if (!this.formStaItemId().trim() || !SyLanguageNamesService.isComplete(this.formNames())) {
      this.message.warning(this.i18n.t('common.requiredFields', 'Vui lòng nhập đầy đủ thông tin bắt buộc'));
      return;
    }
    const isNew = !this.formItemNo();
    this.saving.set(true);
    try {
      const res = await this.service.save({
        itemNo: this.formItemNo(),
        staItemId: this.formStaItemId().trim(),
        names: this.formNames(),
      });
      const fallback = res.success ? (isNew ? 'Thêm thành công!' : 'Sửa thành công!') : isNew ? 'Lưu thất bại!' : 'Sửa thất bại!';
      const text = this.i18n.t(res.messageKey ?? '', fallback);
      if (res.success) {
        this.message.success(text);
        this.editVisible.set(false);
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
    const itemNo = this.selectedNo();
    if (!itemNo) {
      this.message.warning(this.i18n.t('common.selectRowRequired', 'Vui lòng chọn một bản ghi!'));
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('common.confirmDelete', 'Bạn có chắc muốn xóa không?'),
      nzOkDanger: true,
      nzOnOk: async () => {
        try {
          const res = await this.service.delete(itemNo);
          const text = this.i18n.t(res.messageKey ?? '', res.success ? 'Xóa thành công!' : 'Xóa thất bại!');
          if (res.success) {
            this.message.success(text);
            this.selectedNo.set(null);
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
}
