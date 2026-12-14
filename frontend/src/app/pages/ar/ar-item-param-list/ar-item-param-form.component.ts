import { Component, inject, input, model, output, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzSpinModule } from 'ng-zorro-antd/spin';

import { I18nService } from '../../../i18n/i18n.service';
import { ArItemRow, ArItemService } from '../ar-item/ar-item.service';
import { CycleParameterService } from '../cycle-parameter/cycle-parameter.service';
import { ApplyTypeOption, ArItemParamListService, ITEM_PARAM_DATE_TYPES, ITEM_PARAM_UNITS } from './ar-item-param-list.service';

interface ParamForm {
  arParamNo: string | null;
  itemNo: string | null;
  itemName: string;
  cpnyName: string;
  unit: string;
  unitValue: number | null;
  minValue: number | null;
  maxValue: number | null;
  dateTypes: string[];
  cardFlag: number;
  cardFromFlag: number;
  cardFromOffset: number | null;
  cardFromRelation: string;
  cardToFlag: number;
  cardToOffset: number | null;
  cardToRelation: string;
  applyFlag: number;
  applyType: string | null;
  applyFulldayValue: number | null;
  applyCardPriority: number;
  detailContent: string;
  activity: number;
}

/**
 * Form thêm/sửa tham số hạng mục chấm công - port từ addItemParamView.jsp,
 * updateItemParamView.jsp, addItemParameterView.jsp, updateItemParameterView.jsp
 * (dự án cũ). Dùng chung cho viewItemParamList và viewItemParameter.
 * - Thêm mới: chọn hạng mục (hoặc cố định qua fixedItemNo), công ty = công ty đăng nhập,
 *   nhóm = nhóm mặc định ('constant').
 * - Sửa: hạng mục và công ty chỉ hiển thị.
 */
@Component({
  selector: 'app-ar-item-param-form',
  standalone: true,
  imports: [
    FormsModule,
    NgTemplateOutlet,
    NzButtonModule,
    NzCheckboxModule,
    NzFormModule,
    NzGridModule,
    NzInputModule,
    NzInputNumberModule,
    NzModalModule,
    NzSelectModule,
    NzSpinModule,
  ],
  templateUrl: './ar-item-param-form.component.html',
  styleUrl: './ar-item-param-form.component.scss',
})
export class ArItemParamFormComponent {
  private readonly service = inject(ArItemParamListService);
  private readonly itemService = inject(ArItemService);
  private readonly companyService = inject(CycleParameterService);
  private readonly message = inject(NzMessageService);
  protected readonly i18n = inject(I18nService);

  /** Mở/đóng modal (two-way). */
  readonly visible = model(false);
  /** Lưu thành công - màn cha tải lại danh sách. */
  readonly saved = output<void>();
  /** Tiền tố id phần tử theo màn cha. */
  readonly idPrefix = input('aipf');

  protected readonly dateTypeOptions = ITEM_PARAM_DATE_TYPES;
  protected readonly unitOptions = ITEM_PARAM_UNITS;
  protected readonly relationOptions = [
    { value: '＞', key: 'ar.viewitemparameter.title.dayu', fallback: 'Lớn hơn' },
    { value: '＜', key: 'ar.viewitemparameter.title.xiaoyu', fallback: 'Nhỏ hơn' },
    { value: '＝', key: 'ar.viewitemparameter.title.dengyu', fallback: 'Bằng' },
  ];
  protected readonly priorityOptions = [
    { value: 0, key: 'ar.viewitemparameter.title.daka', fallback: 'Quẹt thẻ' },
    { value: 1, key: 'ar.viewitemparameter.title.shenqing', fallback: 'Đăng ký' },
    { value: 2, key: 'ar.viewitemparameter.title.jiaoji', fallback: 'Cùng xuất hiện' },
  ];

  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly itemOptions = signal<ArItemRow[]>([]);
  protected readonly applyTypeOptions = signal<ApplyTypeOption[]>([]);
  /** true: hạng mục cố định (sửa, hoặc thêm từ cây hạng mục). */
  protected readonly itemLocked = signal(false);
  protected readonly form = signal<ParamForm>(this.emptyForm());

  private emptyForm(): ParamForm {
    return {
      arParamNo: null,
      itemNo: null,
      itemName: '',
      cpnyName: '',
      unit: 'MINUTE',
      unitValue: 0.5,
      minValue: 0.5,
      maxValue: null,
      dateTypes: ['1440'],
      cardFlag: 1,
      cardFromFlag: 1,
      cardFromOffset: 0,
      cardFromRelation: '＝',
      cardToFlag: 1,
      cardToOffset: 0,
      cardToRelation: '＝',
      applyFlag: 1,
      applyType: null,
      applyFulldayValue: 8,
      applyCardPriority: 0,
      detailContent: '',
      activity: 1,
    };
  }

  /** Gán một trường cờ Có/Không theo tên (dùng trong template aipfYesNo). */
  protected setField(field: string, value: number): void {
    this.form.update((f) => ({ ...f, [field]: value }));
  }

  protected patch(value: Partial<ParamForm>): void {
    this.form.update((f) => ({ ...f, ...value }));
  }

  /** Mở form thêm mới; fixedItem = hạng mục đang chọn trên cây (viewItemParameter). */
  async openAdd(fixedItem?: { itemNo: string; itemName?: string }): Promise<void> {
    this.form.set(this.emptyForm());
    this.itemLocked.set(!!fixedItem);
    this.visible.set(true);
    this.loading.set(true);
    try {
      const [applyTypes, company, items] = await Promise.all([
        this.service.getApplyTypes(),
        this.companyService.getCurrentCompany(),
        fixedItem ? Promise.resolve<ArItemRow[]>([]) : this.itemService.getList(),
      ]);
      this.applyTypeOptions.set(applyTypes);
      this.itemOptions.set(items);
      this.patch({
        cpnyName: company.cpnyName ?? '',
        itemNo: fixedItem?.itemNo ?? items[0]?.itemNo ?? null,
        itemName: fixedItem?.itemName ?? '',
        applyType: applyTypes[0]?.codeNo ?? null,
      });
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
      this.visible.set(false);
    } finally {
      this.loading.set(false);
    }
  }

  async openEdit(arParamNo: string): Promise<void> {
    this.form.set(this.emptyForm());
    this.itemLocked.set(true);
    this.visible.set(true);
    this.loading.set(true);
    try {
      const [applyTypes, d] = await Promise.all([this.service.getApplyTypes(), this.service.getDetail(arParamNo)]);
      this.applyTypeOptions.set(applyTypes);
      this.form.set({
        arParamNo: d.arParamNo,
        itemNo: d.itemNo ?? null,
        itemName: d.itemName ?? '',
        cpnyName: d.cpnyName || d.cpnyId || '',
        unit: d.unit || 'MINUTE',
        unitValue: d.unitValue ?? null,
        minValue: d.minValue ?? null,
        maxValue: d.maxValue ?? null,
        dateTypes: (d.dateType ?? '').split(',').filter((v) => !!v),
        cardFlag: d.cardFlag ?? 0,
        cardFromFlag: d.cardFromFlag ?? 0,
        cardFromOffset: d.cardFromOffset ?? null,
        cardFromRelation: d.cardFromRelation || '＝',
        cardToFlag: d.cardToFlag ?? 0,
        cardToOffset: d.cardToOffset ?? null,
        cardToRelation: d.cardToRelation || '＝',
        applyFlag: d.applyFlag ?? 0,
        applyType: d.applyType ?? null,
        applyFulldayValue: d.applyFulldayValue ?? null,
        applyCardPriority: d.applyCardPriority ?? 0,
        detailContent: d.detailContent ?? '',
        activity: d.activity === 0 ? 0 : 1,
      });
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
      this.visible.set(false);
    } finally {
      this.loading.set(false);
    }
  }

  protected isDateTypeChecked(value: string): boolean {
    return this.form().dateTypes.includes(value);
  }

  protected toggleDateType(value: string, checked: boolean): void {
    const current = this.form().dateTypes.filter((v) => v !== value);
    // Giữ thứ tự như checkbox bản cũ (1440, 90000425, 1441, 1442).
    const next = checked ? [...current, value] : current;
    this.patch({ dateTypes: ITEM_PARAM_DATE_TYPES.map((d) => d.value).filter((v) => next.includes(v)) });
  }

  close(): void {
    this.visible.set(false);
  }

  async save(): Promise<void> {
    const f = this.form();
    if (!f.itemNo || !f.unit) {
      this.message.warning(this.i18n.t('common.requiredFields', 'Vui lòng nhập đầy đủ thông tin bắt buộc'));
      return;
    }
    const isNew = !f.arParamNo;
    this.saving.set(true);
    try {
      const res = await this.service.save({
        arParamNo: f.arParamNo,
        itemNo: f.itemNo,
        unit: f.unit,
        unitValue: f.unitValue,
        minValue: f.minValue,
        maxValue: f.maxValue,
        cardFlag: f.cardFlag,
        cardFromFlag: f.cardFromFlag,
        cardFromOffset: f.cardFromOffset,
        cardFromRelation: f.cardFromRelation,
        cardToFlag: f.cardToFlag,
        cardToOffset: f.cardToOffset,
        cardToRelation: f.cardToRelation,
        applyFlag: f.applyFlag,
        applyType: f.applyType,
        applyFulldayValue: f.applyFulldayValue,
        applyCardPriority: f.applyCardPriority,
        dateType: f.dateTypes.join(','),
        detailContent: f.detailContent,
        activity: f.activity,
      });
      const fallback = res.success ? (isNew ? 'Thêm thành công!' : 'Sửa thành công!') : isNew ? 'Lưu thất bại!' : 'Sửa thất bại!';
      const text = this.i18n.t(res.messageKey ?? '', fallback);
      if (res.success) {
        this.message.success(text);
        this.visible.set(false);
        this.saved.emit();
      } else {
        this.message.error(text);
      }
    } catch {
      this.message.error(this.i18n.t(isNew ? 'alert.message.add_fail' : 'alert.message.update_fail', 'Lưu thất bại!'));
    } finally {
      this.saving.set(false);
    }
  }
}
