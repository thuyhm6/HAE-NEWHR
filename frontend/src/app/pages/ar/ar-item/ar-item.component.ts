import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzRadioModule } from 'ng-zorro-antd/radio';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';

import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../../core/config/table-pagination.config';
import { I18nService } from '../../../i18n/i18n.service';
import { SyLanguageNamesComponent } from '../../../shared/sy-language-names/sy-language-names.component';
import { SyLanguageName, SyLanguageNamesService } from '../../../shared/sy-language-names/sy-language-names.service';
import { AttendanceExForBatchService, SyCodeOption } from '../../ess/attendance-ex-for-batch/attendance-ex-for-batch.service';
import { AR_ITEM_GROUP_PARENT_CODE, ArItemRow, ArItemService } from './ar-item.service';
import { QuickFilterComponent } from '../../../shared/quick-filter/quick-filter.component';
import { quickFilterRows } from '../../../shared/ess-list-utils';

/**
 * Hạng mục chấm công - port từ ar/attendanceSettings/viewItem.jsp, addItemView.jsp,
 * updateItemView.jsp (dự án Hanwha_HAE cũ).
 * - Tra cứu theo tên hạng mục; toolbar Thêm/Sửa/Xóa theo dòng chọn.
 * - Form: ID hạng mục (không trùng), tên đa ngôn ngữ, tên gọi tắt, nhóm hạng mục
 *   (SY_CODE 1429), trạng thái, chính sách nhân sự, miêu tả.
 * - Xóa bị chặn khi hạng mục đã có tham số (AR_ITEM_PARAM).
 */
@Component({
  selector: 'app-ar-item',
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
    NzRadioModule,
    NzSelectModule,
    NzTableModule,
    SyLanguageNamesComponent,
  ],
  templateUrl: './ar-item.component.html',
  styleUrl: './ar-item.component.scss',
})
export class ArItemComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;

  private readonly service = inject(ArItemService);
  private readonly codeService = inject(AttendanceExForBatchService);
  private readonly languageService = inject(SyLanguageNamesService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  protected readonly i18n = inject(I18nService);

  protected readonly itemName = signal('');
  protected readonly loading = signal(false);
  protected readonly rows = signal<ArItemRow[]>([]);

  /** Lọc nhanh trên dữ liệu đã tải. */
  protected readonly quickFilter = signal('');
  protected readonly filteredRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));
  protected readonly selectedNo = signal<string | null>(null);
  protected readonly groupOptions = signal<SyCodeOption[]>([]);

  protected readonly editVisible = signal(false);
  protected readonly saving = signal(false);
  protected readonly formItemNo = signal<string | null>(null);
  protected readonly formItemId = signal('');
  protected readonly formNames = signal<SyLanguageName[]>([]);
  protected readonly formShortName = signal('');
  protected readonly formGroupCode = signal<string | null>(null);
  protected readonly formActivity = signal(1);
  protected readonly formHrPolicy = signal('');
  protected readonly formDescription = signal('');

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    try {
      this.groupOptions.set(await this.codeService.getCodeList(AR_ITEM_GROUP_PARENT_CODE));
    } catch {
      this.groupOptions.set([]);
    }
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

  async openAdd(): Promise<void> {
    try {
      this.formNames.set(await this.languageService.getLanguageNames());
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
      return;
    }
    this.formItemNo.set(null);
    this.formItemId.set('');
    this.formShortName.set('');
    this.formGroupCode.set(this.groupOptions()[0]?.codeNo ?? null);
    this.formActivity.set(1);
    this.formHrPolicy.set('');
    this.formDescription.set('');
    this.editVisible.set(true);
  }

  async openEdit(itemNo: string | null = this.selectedNo()): Promise<void> {
    if (!itemNo) {
      this.message.warning(this.i18n.t('common.selectRowRequired', 'Vui lòng chọn một bản ghi!'));
      return;
    }
    try {
      const d = await this.service.getDetail(itemNo);
      this.formItemNo.set(d.itemNo);
      this.formItemId.set(d.itemId ?? '');
      this.formNames.set(d.names ?? []);
      this.formShortName.set(d.shortName ?? '');
      this.formGroupCode.set(d.itemGroupCode ?? null);
      this.formActivity.set(d.activity === 0 ? 0 : 1);
      this.formHrPolicy.set(d.hrPolicy ?? '');
      this.formDescription.set(d.description ?? '');
      this.editVisible.set(true);
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    }
  }

  closeEdit(): void {
    this.editVisible.set(false);
  }

  protected codeLabel(opt: SyCodeOption): string {
    return opt.codeName || opt.nameVi || opt.codeNo;
  }

  async save(): Promise<void> {
    if (!this.formItemId().trim() || !SyLanguageNamesService.isComplete(this.formNames())) {
      this.message.warning(this.i18n.t('common.requiredFields', 'Vui lòng nhập đầy đủ thông tin bắt buộc'));
      return;
    }
    const isNew = !this.formItemNo();
    this.saving.set(true);
    try {
      const res = await this.service.save({
        itemNo: this.formItemNo(),
        itemId: this.formItemId().trim(),
        shortName: this.formShortName(),
        itemGroupCode: this.formGroupCode(),
        activity: this.formActivity(),
        hrPolicy: this.formHrPolicy(),
        description: this.formDescription(),
        names: this.formNames(),
      });
      const fallback = res.success ? (isNew ? 'Thêm thành công!' : 'Sửa thành công!') : isNew ? 'Lưu thất bại!' : 'Sửa thất bại!';
      const text = this.i18n.t(res.messageKey ?? '', fallback);
      if (res.success) {
        this.message.success(text);
        this.editVisible.set(false);
        await this.search();
      } else {
        this.message.error(res.message ? `${text} ${res.message}` : text);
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
