import { formatDate } from '@angular/common';
import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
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
import { CycleRow, CycleService } from '../cycle/cycle.service';
import { CycleParameterRow, CycleParameterService } from './cycle-parameter.service';
import { QuickFilterComponent } from '../../../shared/quick-filter/quick-filter.component';
import { quickFilterRows } from '../../../shared/ess-list-utils';

/**
 * Tham số khoảng thời gian - port từ ar/attendanceSettings/viewCycleParameter.jsp,
 * addCycleParamView.jsp, updateCycleParamView.jsp (dự án Hanwha_HAE cũ).
 * - Tra cứu theo tên khoảng thời gian, chỉ trong công ty đăng nhập.
 * - Form: khoảng thời gian (danh mục viewCycle), công ty (cố định = công ty đăng nhập),
 *   ngày bắt đầu/kết thúc (bắt buộc, bắt đầu <= kết thúc), sử dụng Có/Không.
 * - Không cho trùng khoảng thời gian trong cùng công ty.
 */
@Component({
  selector: 'app-cycle-parameter',
  standalone: true,
  imports: [
    QuickFilterComponent,
    FormsModule,
    NzButtonModule,
    NzCardModule,
    NzDatePickerModule,
    NzFormModule,
    NzIconModule,
    NzInputModule,
    NzModalModule,
    NzRadioModule,
    NzSelectModule,
    NzTableModule,
  ],
  templateUrl: './cycle-parameter.component.html',
  styleUrl: './cycle-parameter.component.scss',
})
export class CycleParameterComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;

  private readonly service = inject(CycleParameterService);
  private readonly cycleService = inject(CycleService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  protected readonly i18n = inject(I18nService);

  protected readonly aliasName = signal('');
  protected readonly loading = signal(false);
  protected readonly rows = signal<CycleParameterRow[]>([]);

  /** Lọc nhanh trên dữ liệu đã tải. */
  protected readonly quickFilter = signal('');
  protected readonly filteredRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));
  protected readonly selectedNo = signal<string | null>(null);

  protected readonly cycleOptions = signal<CycleRow[]>([]);
  protected readonly editVisible = signal(false);
  protected readonly saving = signal(false);
  protected readonly formParamNo = signal<string | null>(null);
  protected readonly formStatNo = signal<string | null>(null);
  protected readonly formCpnyName = signal('');
  protected readonly formStartDate = signal<Date | null>(null);
  protected readonly formEndDate = signal<Date | null>(null);
  protected readonly formActivity = signal(1);

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    await this.search();
  }

  async search(): Promise<void> {
    this.loading.set(true);
    try {
      this.rows.set(await this.service.getList(this.aliasName().trim() || undefined));
      this.selectedNo.set(null);
    } catch {
      this.rows.set([]);
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.loading.set(false);
    }
  }

  private async loadCycles(): Promise<void> {
    this.cycleOptions.set(await this.cycleService.getList());
  }

  async openAdd(): Promise<void> {
    try {
      const [, company] = await Promise.all([this.loadCycles(), this.service.getCurrentCompany()]);
      this.formCpnyName.set(company.cpnyName ?? '');
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
      return;
    }
    this.formParamNo.set(null);
    this.formStatNo.set(this.cycleOptions()[0]?.statNo ?? null);
    this.formStartDate.set(null);
    this.formEndDate.set(null);
    this.formActivity.set(1);
    this.editVisible.set(true);
  }

  async openEdit(paramNo: string | null = this.selectedNo()): Promise<void> {
    if (!paramNo) {
      this.message.warning(this.i18n.t('common.selectRowRequired', 'Vui lòng chọn một bản ghi!'));
      return;
    }
    try {
      const [, d] = await Promise.all([this.loadCycles(), this.service.getDetail(paramNo)]);
      this.formParamNo.set(d.paramNo);
      this.formStatNo.set(d.statNo ?? null);
      this.formCpnyName.set(d.cpnyName || d.cpnyId || '');
      this.formStartDate.set(this.parseDmy(d.startDate));
      this.formEndDate.set(this.parseDmy(d.endDate));
      this.formActivity.set(d.activity === 0 ? 0 : 1);
      this.editVisible.set(true);
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    }
  }

  closeEdit(): void {
    this.editVisible.set(false);
  }

  private parseDmy(value?: string): Date | null {
    const m = value?.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    return m ? new Date(+m[3], +m[2] - 1, +m[1]) : null;
  }

  private toDmy(value: Date): string {
    return formatDate(value, 'dd/MM/yyyy', 'en-US');
  }

  async save(): Promise<void> {
    const statNo = this.formStatNo();
    const start = this.formStartDate();
    const end = this.formEndDate();
    if (!statNo || !start || !end) {
      this.message.warning(this.i18n.t('common.requiredFields', 'Vui lòng nhập đầy đủ thông tin bắt buộc'));
      return;
    }
    if (formatDate(start, 'yyyyMMdd', 'en-US') > formatDate(end, 'yyyyMMdd', 'en-US')) {
      this.message.error(this.i18n.t('ar.alert.message.startDate_endDate', 'Ngày kết thúc không được nhỏ hơn ngày bắt đầu!'));
      return;
    }
    const isNew = !this.formParamNo();
    this.saving.set(true);
    try {
      const res = await this.service.save({
        paramNo: this.formParamNo(),
        statNo,
        startDate: this.toDmy(start),
        endDate: this.toDmy(end),
        activity: this.formActivity(),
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
    const paramNo = this.selectedNo();
    if (!paramNo) {
      this.message.warning(this.i18n.t('common.selectRowRequired', 'Vui lòng chọn một bản ghi!'));
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('common.confirmDelete', 'Bạn có chắc muốn xóa không?'),
      nzOkDanger: true,
      nzOnOk: async () => {
        try {
          const res = await this.service.delete(paramNo);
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
