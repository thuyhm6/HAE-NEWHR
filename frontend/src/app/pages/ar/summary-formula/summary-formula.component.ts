import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzEmptyModule } from 'ng-zorro-antd/empty';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzRadioModule } from 'ng-zorro-antd/radio';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzTableModule } from 'ng-zorro-antd/table';

import { I18nService } from '../../../i18n/i18n.service';
import { SummaryItemRow } from '../summary-item/summary-item.service';
import {
  FormulaCode,
  SUMMARY_FORMULA_FIXED_CODES,
  SummaryFormulaRow,
  SummaryFormulaService,
  formulaToDisplay,
} from './summary-formula.service';
import { QuickFilterComponent } from '../../../shared/quick-filter/quick-filter.component';
import { quickFilterRows } from '../../../shared/ess-list-utils';

/** Ô soạn công thức đang nhận ký tự chèn từ công cụ. */
type FormulaTarget = 'condition' | 'formular';

/**
 * Công thức tổng hợp - port từ ar/attendanceSettings/viewSummaryFormula.jsp + viewFormulaList.jsp +
 * add/updateSummaryFormulaView.jsp + ViewFormularTool.jsp (dự án cũ).
 * - Trái: danh sách hạng mục tổng hợp; phải: công thức của hạng mục (STT / Điều kiện / Công thức, hiển thị theo tên).
 * - Thêm/Sửa: 2 ô Điều kiện/Công thức + "Công cụ" chèn mã hạng mục chấm công, tổng hợp, thông tin cơ bản, phép tính.
 */
@Component({
  selector: 'app-summary-formula',
  standalone: true,
  imports: [
    QuickFilterComponent,
    FormsModule,
    NzButtonModule,
    NzCardModule,
    NzEmptyModule,
    NzFormModule,
    NzIconModule,
    NzInputModule,
    NzModalModule,
    NzRadioModule,
    NzSpinModule,
    NzTableModule,
  ],
  templateUrl: './summary-formula.component.html',
  styleUrl: './summary-formula.component.scss',
})
export class SummaryFormulaComponent implements OnInit {
  private readonly service = inject(SummaryFormulaService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  protected readonly i18n = inject(I18nService);

  protected readonly treeLoading = signal(false);
  protected readonly items = signal<SummaryItemRow[]>([]);
  protected readonly currentItem = signal<SummaryItemRow | null>(null);
  protected readonly listLoading = signal(false);
  protected readonly formulas = signal<SummaryFormulaRow[]>([]);
  protected readonly selectedNo = signal<string | null>(null);

  private readonly codeNames = signal<FormulaCode[]>([]);
  /** Bảng mã -> tên dùng để hiển thị công thức. */
  private readonly codeMap = computed(() => {
    const map = new Map<string, string>();
    for (const c of this.codeNames()) {
      if (c.code && c.name) map.set(c.code, c.name);
    }
    for (const f of SUMMARY_FORMULA_FIXED_CODES) map.set(f.code, this.i18n.t(f.key, f.fallback));
    return map;
  });
  protected readonly displayRows = computed(() =>
    this.formulas().map((f) => ({
      ...f,
      conditionText: formulaToDisplay(f.condition, this.codeMap()),
      formularText: formulaToDisplay(f.formular, this.codeMap()),
    })),
  );

  /** Lọc nhanh trên dữ liệu đã tải. */
  protected readonly quickFilter = signal('');
  protected readonly filteredDisplayRows = computed(() => quickFilterRows(this.displayRows(), this.quickFilter()));

  // ===== Modal thêm/sửa =====
  protected readonly editVisible = signal(false);
  protected readonly editLoading = signal(false);
  protected readonly saving = signal(false);
  protected readonly formNo = signal<string | null>(null);
  protected readonly formCondition = signal('');
  protected readonly formFormular = signal('');
  protected readonly modalTitle = computed(() =>
    this.formNo()
      ? `${this.i18n.t('ar.viewSummaryFormula.modal.editTitlePrefix', 'Cập nhật Công thức Số:')} ${this.formNo()}`
      : this.i18n.t('ar.viewSummaryFormula.modal.addTitle', 'Thêm mới Công thức'),
  );

  // ===== Công cụ =====
  protected readonly toolVisible = signal(false);
  protected readonly toolTarget = signal<FormulaTarget>('condition');
  protected readonly attItems = signal<FormulaCode[]>([]);
  protected readonly basicInfos = signal<FormulaCode[]>([]);
  protected readonly calcButtons: string[][] = [
    ['1', '2', '3', '+', "'"],
    ['4', '5', '6', '-', 'in'],
    ['7', '8', '9', '*', 'and'],
    ['(', '0', ')', '%', 'or'],
    ['=', '<', 'between', '>', '<>'],
  ];

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    this.treeLoading.set(true);
    try {
      const [items, codes] = await Promise.all([this.service.getItems(), this.service.getCodeNames()]);
      this.items.set(items);
      this.codeNames.set(codes);
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.treeLoading.set(false);
    }
  }

  async selectItem(item: SummaryItemRow): Promise<void> {
    this.currentItem.set(item);
    this.selectedNo.set(null);
    await this.loadFormulas();
  }

  private async loadFormulas(): Promise<void> {
    const item = this.currentItem();
    if (!item) return;
    this.listLoading.set(true);
    try {
      this.formulas.set(await this.service.getList(item.itemNo));
      if (!this.formulas().some((f) => f.formularNo === this.selectedNo())) this.selectedNo.set(null);
    } catch {
      this.formulas.set([]);
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.listLoading.set(false);
    }
  }

  openAdd(): void {
    if (!this.currentItem()) {
      this.message.warning(
        this.i18n.t('ar.viewSummaryFormula.msg.selectItemFirst', 'Vui lòng chọn Hạng mục ở cây bên trái trước khi thêm công thức!'),
      );
      return;
    }
    this.formNo.set(null);
    this.formCondition.set('');
    this.formFormular.set('');
    this.toolVisible.set(false);
    this.editVisible.set(true);
  }

  async openEdit(formularNo?: string): Promise<void> {
    const target = formularNo ?? this.selectedNo();
    if (!target) {
      this.message.warning(this.i18n.t('common.selectRowRequired', 'Vui lòng chọn một bản ghi!'));
      return;
    }
    this.selectedNo.set(target);
    this.editLoading.set(true);
    try {
      const d = await this.service.getDetail(target);
      this.formNo.set(d.formularNo);
      this.formCondition.set(d.condition ?? '');
      this.formFormular.set(d.formular ?? '');
      this.toolVisible.set(false);
      this.editVisible.set(true);
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.editLoading.set(false);
    }
  }

  async toggleTool(): Promise<void> {
    if (this.toolVisible()) {
      this.toolVisible.set(false);
      return;
    }
    if (!this.attItems().length && !this.basicInfos().length) {
      try {
        const [att, basic] = await Promise.all([this.service.getAttItems(), this.service.getBasicInfos()]);
        this.attItems.set(att);
        this.basicInfos.set(basic);
      } catch {
        this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
        return;
      }
    }
    this.toolVisible.set(true);
  }

  /** Chèn giá trị vào cuối ô đang chọn, kèm khoảng trắng (filltext bản cũ). */
  insert(value: string): void {
    const text = value + ' ';
    if (this.toolTarget() === 'condition') this.formCondition.update((v) => v + text);
    else this.formFormular.update((v) => v + text);
  }

  /** Chèn mã tham chiếu: tiền tố " ATT_ITEM." / " STA_ITEM." + mã (filltext_ar_formular1 bản cũ). */
  insertCode(prefix: 'ATT_ITEM.' | 'STA_ITEM.', code?: string): void {
    if (code) this.insert(` ${prefix}${code}`);
  }

  async save(): Promise<void> {
    const item = this.currentItem();
    if (!item) {
      this.message.warning(this.i18n.t('ar.viewSummaryFormula.msg.noItemSelected', 'Lỗi: Chưa chọn Hạng mục'));
      return;
    }
    if (!this.formFormular().trim()) {
      this.message.warning(this.i18n.t('ar.viewSummaryFormula.msg.enterFormula', 'Vui lòng nhập nội dung công thức!'));
      return;
    }
    const isNew = !this.formNo();
    this.saving.set(true);
    try {
      const res = await this.service.save({
        formularNo: this.formNo(),
        itemNo: item.itemNo,
        condition: this.formCondition(),
        formular: this.formFormular(),
      });
      const fallback = res.success ? (isNew ? 'Thêm thành công!' : 'Sửa thành công!') : isNew ? 'Lưu thất bại!' : 'Sửa thất bại!';
      const text = this.i18n.t(res.messageKey ?? '', fallback);
      if (res.success) {
        this.message.success(text);
        this.editVisible.set(false);
        await this.loadFormulas();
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
    const formularNo = this.selectedNo();
    if (!formularNo) {
      this.message.warning(this.i18n.t('common.selectRowRequired', 'Vui lòng chọn một bản ghi!'));
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('ar.viewSummaryFormula.confirm.delete', 'Bạn có chắc chắn muốn xóa công thức này?'),
      nzOkDanger: true,
      nzOnOk: async () => {
        try {
          const res = await this.service.delete(formularNo);
          const text = this.i18n.t(res.messageKey ?? '', res.success ? 'Xóa thành công!' : 'Xóa thất bại!');
          if (res.success) {
            this.message.success(text);
            this.selectedNo.set(null);
            await this.loadFormulas();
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
