import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzRadioModule } from 'ng-zorro-antd/radio';
import { NzTableModule } from 'ng-zorro-antd/table';

import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../../core/config/table-pagination.config';
import { I18nService } from '../../../i18n/i18n.service';
import { SyLanguageNamesComponent } from '../../../shared/sy-language-names/sy-language-names.component';
import { SyLanguageName, SyLanguageNamesService } from '../../../shared/sy-language-names/sy-language-names.service';
import { CycleRow, CycleService } from './cycle.service';
import { QuickFilterComponent } from '../../../shared/quick-filter/quick-filter.component';
import { quickFilterRows } from '../../../shared/ess-list-utils';

/**
 * Khoảng thời gian chấm công - port từ ar/attendanceSettings/viewCycle.jsp,
 * addCycleView.jsp, updateCycleView.jsp (dự án Hanwha_HAE cũ).
 * - Tra cứu theo tên khoảng thời gian; toolbar Thêm/Sửa/Xóa theo dòng chọn.
 * - Form: tên đa ngôn ngữ (<ait:SyLanguage/>), ngày bắt đầu/kết thúc (1-31), sử dụng Có/Không.
 * - Xóa bị chặn khi khoảng thời gian đã được dùng ở tham số công ty.
 */
@Component({
  selector: 'app-cycle',
  standalone: true,
  imports: [
    QuickFilterComponent,
    FormsModule,
    NzButtonModule,
    NzCardModule,
    NzFormModule,
    NzGridModule,
    NzIconModule,
    NzInputModule,
    NzInputNumberModule,
    NzModalModule,
    NzRadioModule,
    NzTableModule,
    SyLanguageNamesComponent,
  ],
  templateUrl: './cycle.component.html',
  styleUrl: './cycle.component.scss',
})
export class CycleComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;

  private readonly service = inject(CycleService);
  private readonly languageService = inject(SyLanguageNamesService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  protected readonly i18n = inject(I18nService);

  protected readonly statName = signal('');
  protected readonly loading = signal(false);
  protected readonly rows = signal<CycleRow[]>([]);

  /** Lọc nhanh trên dữ liệu đã tải. */
  protected readonly quickFilter = signal('');
  protected readonly filteredRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));
  protected readonly selectedNo = signal<string | null>(null);

  protected readonly editVisible = signal(false);
  protected readonly saving = signal(false);
  protected readonly formStatNo = signal<string | null>(null);
  protected readonly formNames = signal<SyLanguageName[]>([]);
  protected readonly formStartDay = signal<number | null>(null);
  protected readonly formEndDay = signal<number | null>(null);
  protected readonly formActivity = signal(1);

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    await this.search();
  }

  async search(): Promise<void> {
    this.loading.set(true);
    try {
      this.rows.set(await this.service.getList(this.statName().trim() || undefined));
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
    this.formStatNo.set(null);
    this.formStartDay.set(null);
    this.formEndDay.set(null);
    this.formActivity.set(1);
    this.editVisible.set(true);
  }

  async openEdit(statNo: string | null = this.selectedNo()): Promise<void> {
    if (!statNo) {
      this.message.warning(this.i18n.t('common.selectRowRequired', 'Vui lòng chọn một bản ghi!'));
      return;
    }
    try {
      const d = await this.service.getDetail(statNo);
      this.formStatNo.set(d.statNo);
      this.formNames.set(d.names ?? []);
      this.formStartDay.set(d.startDay ?? null);
      this.formEndDay.set(d.endDay ?? null);
      this.formActivity.set(d.activity === 0 ? 0 : 1);
      this.editVisible.set(true);
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    }
  }

  closeEdit(): void {
    this.editVisible.set(false);
  }

  private validDay(v: number | null): boolean {
    return v != null && Number.isInteger(v) && v >= 1 && v <= 31;
  }

  async save(): Promise<void> {
    if (!SyLanguageNamesService.isComplete(this.formNames()) || !this.validDay(this.formStartDay()) || !this.validDay(this.formEndDay())) {
      this.message.warning(this.i18n.t('common.requiredFields', 'Vui lòng nhập đầy đủ thông tin bắt buộc'));
      return;
    }
    const isNew = !this.formStatNo();
    this.saving.set(true);
    try {
      const res = await this.service.save({
        statNo: this.formStatNo(),
        startDay: this.formStartDay(),
        endDay: this.formEndDay(),
        activity: this.formActivity(),
        names: this.formNames(),
      });
      const fallback = isNew ? (res.success ? 'Thêm thành công!' : 'Lưu thất bại!') : res.success ? 'Sửa thành công!' : 'Sửa thất bại!';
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
    const statNo = this.selectedNo();
    if (!statNo) {
      this.message.warning(this.i18n.t('common.selectRowRequired', 'Vui lòng chọn một bản ghi!'));
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('common.confirmDelete', 'Bạn có chắc muốn xóa không?'),
      nzOkDanger: true,
      nzOnOk: async () => {
        try {
          const res = await this.service.delete(statNo);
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
