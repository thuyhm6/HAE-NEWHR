import { Component, OnInit, computed, inject, signal } from '@angular/core';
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

import { I18nService } from '../../../i18n/i18n.service';
import { CycleParameterService } from '../cycle-parameter/cycle-parameter.service';
import { SummaryItemRow } from '../summary-item/summary-item.service';
import {
  SUMMARY_PARAM_MIN_UNITS,
  SUMMARY_PARAM_UNITS,
  SummaryParamItemRow,
  SummaryParamItemService,
} from './summary-param-item.service';
import { QuickFilterComponent } from '../../../shared/quick-filter/quick-filter.component';
import { quickFilterRows } from '../../../shared/ess-list-utils';

/**
 * Thông số hạng mục tổng hợp - port từ ar/attendanceSettings/viewSummaryParamItem.jsp,
 * addSummaryParamItemView.jsp, updateSummaryParamItemView.jsp (dự án cũ).
 * - Bảng theo công ty đăng nhập, sắp theo thứ tự tính (CAL_ORDER), nút lên/xuống đổi thứ tự.
 * - Thêm: chọn hạng mục chưa có thông số; Sửa: đơn vị, giá trị nhỏ nhất, trạng thái; Xóa: xóa mềm
 *   (không cho xóa nếu cột đã tồn tại trong bảng AR_SUMMARY_<CPNY>).
 */
@Component({
  selector: 'app-summary-param-item',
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
  ],
  templateUrl: './summary-param-item.component.html',
  styleUrl: './summary-param-item.component.scss',
})
export class SummaryParamItemComponent implements OnInit {
  private readonly service = inject(SummaryParamItemService);
  private readonly companyService = inject(CycleParameterService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  protected readonly i18n = inject(I18nService);

  protected readonly unitOptions = SUMMARY_PARAM_UNITS;
  protected readonly minUnitOptions = SUMMARY_PARAM_MIN_UNITS;

  protected readonly itemName = signal('');
  protected readonly loading = signal(false);
  protected readonly rows = signal<SummaryParamItemRow[]>([]);

  /** Lọc nhanh trên dữ liệu đã tải. */
  protected readonly quickFilter = signal('');
  protected readonly filteredRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));
  protected readonly selectedNo = signal<string | null>(null);
  protected readonly moving = signal(false);

  protected readonly editVisible = signal(false);
  protected readonly editLoading = signal(false);
  protected readonly saving = signal(false);
  protected readonly companyName = signal('');
  protected readonly itemOptions = signal<SummaryItemRow[]>([]);
  protected readonly formParamNo = signal<string | null>(null);
  protected readonly formItemNo = signal<string | null>(null);
  protected readonly formItemName = signal('');
  protected readonly formUnit = signal('HOUR');
  protected readonly formMinUnit = signal('1');
  protected readonly formActivity = signal(1);
  protected readonly modalTitle = computed(() =>
    this.formParamNo() ? this.i18n.t('common.edit', 'Sửa') : this.i18n.t('common.add', 'Thêm'),
  );

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    await this.search();
  }

  async search(): Promise<void> {
    this.loading.set(true);
    try {
      this.rows.set(await this.service.getList(this.itemName().trim()));
      if (!this.rows().some((r) => r.paramNo === this.selectedNo())) this.selectedNo.set(null);
    } catch {
      this.rows.set([]);
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.loading.set(false);
    }
  }

  protected unitLabel(unit?: string): string {
    const opt = this.unitOptions.find((u) => u.value === unit);
    return opt ? this.i18n.t(opt.key, opt.fallback) : (unit ?? '');
  }

  /** Đổi thứ tự với dòng liền trên/dưới (updateSummaryParamItemOrder bản cũ). */
  async move(index: number, step: -1 | 1): Promise<void> {
    // index là vị trí trên bảng (có thể đang lọc nhanh) -> quy về vị trí thật để đổi đúng dòng liền kề.
    const list = this.rows();
    const a = this.filteredRows()[index];
    const b = list[list.indexOf(a) + step];
    if (!a || !b || this.moving()) return;
    this.moving.set(true);
    try {
      const res = await this.service.swapOrder(a.paramNo, b.paramNo);
      const text = this.i18n.t(res.messageKey ?? '', res.success ? 'Sắp xếp lại thứ tự thành công' : 'Sắp xếp thứ tự thất bại');
      if (res.success) {
        this.message.success(text);
        await this.search();
      } else {
        this.message.error(text);
      }
    } catch {
      this.message.error(this.i18n.t('ar.alert.message.viewsummaryitem.rerowfail', 'Sắp xếp thứ tự thất bại'));
    } finally {
      this.moving.set(false);
    }
  }

  private async ensureCompany(): Promise<void> {
    if (!this.companyName()) {
      this.companyName.set((await this.companyService.getCurrentCompany()).cpnyName ?? '');
    }
  }

  async openAdd(): Promise<void> {
    this.editLoading.set(true);
    try {
      const [items] = await Promise.all([this.service.getAvailableItems(), this.ensureCompany()]);
      this.itemOptions.set(items);
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
      return;
    } finally {
      this.editLoading.set(false);
    }
    this.formParamNo.set(null);
    this.formItemNo.set(this.itemOptions()[0]?.itemNo ?? null);
    this.formItemName.set('');
    this.formUnit.set('HOUR');
    this.formMinUnit.set('1');
    this.formActivity.set(1);
    this.editVisible.set(true);
  }

  async openEdit(paramNo?: string): Promise<void> {
    const target = paramNo ?? this.selectedNo();
    if (!target) {
      this.message.warning(this.i18n.t('common.selectRowRequired', 'Vui lòng chọn một bản ghi!'));
      return;
    }
    this.selectedNo.set(target);
    this.editLoading.set(true);
    try {
      const [d] = await Promise.all([this.service.getDetail(target), this.ensureCompany()]);
      this.formParamNo.set(d.paramNo);
      this.formItemNo.set(d.itemNo);
      this.formItemName.set(d.itemName ?? '');
      this.formUnit.set(d.unit ?? 'HOUR');
      this.formMinUnit.set(this.minUnitOptions.includes(d.minUnit ?? '') ? (d.minUnit as string) : this.normalizeMinUnit(d.minUnit));
      this.formActivity.set(d.activity === 0 ? 0 : 1);
      this.editVisible.set(true);
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.editLoading.set(false);
    }
  }

  /** Oracle trả ".5" cho 0.5 -> chuẩn hóa về đúng giá trị option. */
  private normalizeMinUnit(value?: string): string {
    const n = Number(value);
    return this.minUnitOptions.find((o) => Number(o) === n) ?? '1';
  }

  async save(): Promise<void> {
    const itemNo = this.formItemNo();
    if (!itemNo) {
      this.message.warning(this.i18n.t('common.requiredFields', 'Vui lòng nhập đầy đủ thông tin bắt buộc'));
      return;
    }
    const isNew = !this.formParamNo();
    this.saving.set(true);
    try {
      const res = await this.service.save({
        paramNo: this.formParamNo(),
        itemNo,
        unit: this.formUnit(),
        minUnit: this.formMinUnit(),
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
