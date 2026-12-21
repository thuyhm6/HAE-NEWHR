import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzEmptyModule } from 'ng-zorro-antd/empty';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzRadioModule } from 'ng-zorro-antd/radio';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTimePickerModule } from 'ng-zorro-antd/time-picker';

import { I18nService } from '../../../i18n/i18n.service';
import { SyLanguageNamesComponent } from '../../../shared/sy-language-names/sy-language-names.component';
import { SyLanguageName, SyLanguageNamesService } from '../../../shared/sy-language-names/sy-language-names.service';
import { AttendanceExForBatchService, SyCodeOption } from '../../ess/attendance-ex-for-batch/attendance-ex-for-batch.service';
import { ArItemRow, ArItemService } from '../ar-item/ar-item.service';
import { SHIFT_DATATYPE_PARENT_CODE, SHIFT_DEFAULT_ITEM_NO, ShiftParamRow, ShiftRow, ShiftService } from './shift.service';
import { QuickFilterComponent } from '../../../shared/quick-filter/quick-filter.component';
import { quickFilterRows } from '../../../shared/ess-list-utils';

/** Một dòng tham số ca đang nhập trên form thêm mới (bảng createTable bản cũ). */
interface ParamDraft {
  key: number;
  from: Date | null;
  to: Date | null;
  itemNo: string | null;
  beginDayOffset: number;
  endDayOffset: number;
}

/**
 * Ca làm việc - port từ ar/attendanceSettings/viewShift.jsp, viewShiftParameter.jsp,
 * addShiftView.jsp, updateShiftView.jsp (dự án Hanwha_HAE cũ).
 * - Toolbar Thêm/Xóa/Sửa; trái: "Bảng ca làm"; phải: tham số của ca đang chọn.
 * - Thêm: tên đa ngôn ngữ, ID ca, tính chất ca, thời gian trừ, giờ bắt đầu tăng ca,
 *   thời gian làm việc, các dòng tham số ca (giờ, hạng mục, ngày bắt đầu/kết thúc).
 * - Sửa: chỉ đổi ID ca, tên, giờ bắt đầu tăng ca, thời gian làm việc (tham số chỉ xem).
 * - Xóa: xóa mềm ca và tham số ca.
 */
@Component({
  selector: 'app-shift',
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
    NzInputNumberModule,
    NzModalModule,
    NzRadioModule,
    NzSelectModule,
    NzSpinModule,
    NzTableModule,
    NzTimePickerModule,
    SyLanguageNamesComponent,
  ],
  templateUrl: './shift.component.html',
  styleUrl: './shift.component.scss',
})
export class ShiftComponent implements OnInit {
  private readonly service = inject(ShiftService);
  private readonly itemService = inject(ArItemService);
  private readonly codeService = inject(AttendanceExForBatchService);
  private readonly languageService = inject(SyLanguageNamesService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  protected readonly i18n = inject(I18nService);

  protected readonly treeLoading = signal(false);
  protected readonly shifts = signal<ShiftRow[]>([]);
  protected readonly currentShift = signal<ShiftRow | null>(null);
  protected readonly paramsLoading = signal(false);
  protected readonly params = signal<ShiftParamRow[]>([]);

  /** Lọc nhanh trên dữ liệu đã tải. */
  protected readonly quickFilter = signal('');
  protected readonly filteredParams = computed(() => quickFilterRows(this.params(), this.quickFilter()));

  protected readonly datatypeOptions = signal<SyCodeOption[]>([]);
  protected readonly itemOptions = signal<ArItemRow[]>([]);

  protected readonly editVisible = signal(false);
  protected readonly editLoading = signal(false);
  protected readonly saving = signal(false);
  protected readonly formShiftNo = signal<string | null>(null);
  protected readonly formShiftId = signal('');
  protected readonly formNames = signal<SyLanguageName[]>([]);
  protected readonly formDatatype = signal<string | null>(null);
  protected readonly formDatatypeName = signal('');
  protected readonly formDeductTime = signal<number | null>(null);
  protected readonly formOtStart = signal<Date | null>(null);
  protected readonly formWorkFrom = signal<Date | null>(null);
  protected readonly formWorkTo = signal<Date | null>(null);
  protected readonly formDrafts = signal<ParamDraft[]>([]);
  /** Tham số ca hiện có (form sửa - chỉ xem). */
  protected readonly formParams = signal<ShiftParamRow[]>([]);
  protected readonly isEdit = computed(() => !!this.formShiftNo());
  private draftSeq = 0;

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    await this.loadShifts();
  }

  private async loadShifts(): Promise<void> {
    this.treeLoading.set(true);
    try {
      this.shifts.set(await this.service.getList());
      const current = this.currentShift();
      if (current && !this.shifts().some((s) => s.shiftNo === current.shiftNo)) {
        this.currentShift.set(null);
        this.params.set([]);
      }
    } catch {
      this.shifts.set([]);
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.treeLoading.set(false);
    }
  }

  async selectShift(shift: ShiftRow): Promise<void> {
    this.currentShift.set(shift);
    await this.loadParams();
  }

  private async loadParams(): Promise<void> {
    const shift = this.currentShift();
    if (!shift) return;
    this.paramsLoading.set(true);
    try {
      this.params.set(await this.service.getParams(shift.shiftNo));
    } catch {
      this.params.set([]);
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.paramsLoading.set(false);
    }
  }

  /** Nhãn ngày bắt đầu/kết thúc trên bảng (viewShiftParameter.jsp: 0 hôm nay, 1 ngày tiếp theo, khác = hôm qua). */
  protected offsetLabel(offset?: number): string {
    if (offset === 0) return this.i18n.t('ar.viewshift.title.dangri', 'Hôm nay');
    if (offset === 1) return this.i18n.t('ar.viewshift.title.ciri', 'Ngày tiếp theo');
    return this.i18n.t('ar.viewShiftParameter.QIANRI.b', 'Hôm qua');
  }

  protected codeLabel(opt: SyCodeOption): string {
    return opt.codeName || opt.nameVi || opt.codeNo;
  }

  private toHm(value: Date | null): string {
    if (!value) return '';
    return `${String(value.getHours()).padStart(2, '0')}:${String(value.getMinutes()).padStart(2, '0')}`;
  }

  private fromHm(value?: string | null): Date | null {
    const m = value?.match(/^(\d{1,2}):?(\d{2})$/);
    if (!m) return null;
    const d = new Date();
    d.setHours(+m[1], +m[2], 0, 0);
    return d;
  }

  /** Tách SHIFT_SHORTNAME "HHMM-HHMM[休]" thành giờ bắt đầu/kết thúc làm việc. */
  private parseShortName(value?: string): [Date | null, Date | null] {
    const m = value?.match(/^(\d{2})(\d{2})-(\d{2})(\d{2})/);
    return m ? [this.fromHm(`${m[1]}:${m[2]}`), this.fromHm(`${m[3]}:${m[4]}`)] : [null, null];
  }

  private async ensureOptions(): Promise<void> {
    if (!this.datatypeOptions().length) {
      this.datatypeOptions.set(await this.codeService.getCodeList(SHIFT_DATATYPE_PARENT_CODE));
    }
    if (!this.itemOptions().length) {
      this.itemOptions.set((await this.itemService.getList()).filter((i) => i.activity === 1));
    }
  }

  async openAdd(): Promise<void> {
    this.editLoading.set(true);
    try {
      const [names] = await Promise.all([this.languageService.getLanguageNames(), this.ensureOptions()]);
      this.formNames.set(names);
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
      return;
    } finally {
      this.editLoading.set(false);
    }
    this.formShiftNo.set(null);
    this.formShiftId.set('');
    this.formDatatype.set(this.datatypeOptions()[0]?.codeNo ?? null);
    this.formDatatypeName.set('');
    this.formDeductTime.set(null);
    this.formOtStart.set(null);
    this.formWorkFrom.set(null);
    this.formWorkTo.set(null);
    this.formDrafts.set([]);
    this.formParams.set([]);
    this.editVisible.set(true);
  }

  async openEdit(): Promise<void> {
    const shift = this.currentShift();
    if (!shift) {
      this.message.warning(this.i18n.t('ar.viewshift.msg.selectShiftToEdit', 'Vui lòng chọn 1 ca trên cây để sửa.'));
      return;
    }
    this.editLoading.set(true);
    try {
      const d = await this.service.getDetail(shift.shiftNo);
      const [workFrom, workTo] = this.parseShortName(d.shiftShortName);
      this.formShiftNo.set(d.shiftNo);
      this.formShiftId.set(d.shiftId ?? '');
      this.formNames.set(d.names ?? []);
      this.formDatatype.set(d.datatype ?? null);
      this.formDatatypeName.set(d.datatypeName ?? '');
      this.formDeductTime.set(d.deductTime ?? null);
      this.formOtStart.set(this.fromHm(d.otTimeStart));
      this.formWorkFrom.set(workFrom);
      this.formWorkTo.set(workTo);
      this.formDrafts.set([]);
      this.formParams.set(d.params ?? []);
      this.editVisible.set(true);
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.editLoading.set(false);
    }
  }

  closeEdit(): void {
    this.editVisible.set(false);
  }

  addDraft(): void {
    const defaultItem = this.itemOptions().some((i) => i.itemNo === SHIFT_DEFAULT_ITEM_NO)
      ? SHIFT_DEFAULT_ITEM_NO
      : (this.itemOptions()[0]?.itemNo ?? null);
    this.formDrafts.update((list) => [
      ...list,
      { key: ++this.draftSeq, from: null, to: null, itemNo: defaultItem, beginDayOffset: 0, endDayOffset: 0 },
    ]);
  }

  removeDraft(key: number): void {
    this.formDrafts.update((list) => list.filter((d) => d.key !== key));
  }

  patchDraft(key: number, value: Partial<ParamDraft>): void {
    this.formDrafts.update((list) => list.map((d) => (d.key === key ? { ...d, ...value } : d)));
  }

  async save(): Promise<void> {
    if (!this.formShiftId().trim() || !SyLanguageNamesService.isComplete(this.formNames())) {
      this.message.warning(this.i18n.t('common.requiredFields', 'Vui lòng nhập đầy đủ thông tin bắt buộc'));
      return;
    }
    const drafts = this.formDrafts();
    if (!this.isEdit()) {
      if (!drafts.length) {
        this.message.warning(this.i18n.t('ar.alert.message.viewshift.bancicanshuxinxin', 'Thêm thông tin thông số ca làm'));
        return;
      }
      if (drafts.some((d) => !d.from)) {
        this.message.warning(this.i18n.t('ar.alert.message.viewshift.makesurnstarttime', 'Nhập chính xác thời gian bắt đầu'));
        return;
      }
      if (drafts.some((d) => !d.to)) {
        this.message.warning(this.i18n.t('ar.alert.message.viewshift.makesurnendtime', 'Nhập chính xác thời gian kết thúc'));
        return;
      }
      if (drafts.some((d) => !d.itemNo)) {
        this.message.warning(this.i18n.t('ar.viewshift.msg.selectItem', 'Vui lòng chọn Hạng mục (Item).'));
        return;
      }
    }
    const isNew = !this.isEdit();
    this.saving.set(true);
    try {
      const res = await this.service.save({
        shiftNo: this.formShiftNo(),
        shiftId: this.formShiftId().trim(),
        datatype: this.formDatatype(),
        deductTime: this.formDeductTime(),
        otTimeStart: this.toHm(this.formOtStart()),
        workFrom: this.toHm(this.formWorkFrom()),
        workTo: this.toHm(this.formWorkTo()),
        names: this.formNames(),
        params: isNew
          ? drafts.map((d) => ({
              itemNo: d.itemNo as string,
              fromTime: this.toHm(d.from),
              toTime: this.toHm(d.to),
              beginDayOffset: d.beginDayOffset,
              endDayOffset: d.endDayOffset,
            }))
          : [],
      });
      const fallback = res.success ? (isNew ? 'Thêm thành công!' : 'Sửa thành công!') : isNew ? 'Lưu thất bại!' : 'Sửa thất bại!';
      const text = this.i18n.t(res.messageKey ?? '', fallback);
      if (res.success) {
        this.message.success(text);
        this.editVisible.set(false);
        await this.loadShifts();
        await this.loadParams();
      } else {
        this.message.error(text);
      }
    } catch {
      this.message.error(this.i18n.t(isNew ? 'alert.message.add_fail' : 'alert.message.update_fail', 'Lưu thất bại!'));
    } finally {
      this.saving.set(false);
    }
  }

  deleteCurrent(): void {
    const shift = this.currentShift();
    if (!shift) {
      this.message.warning(this.i18n.t('ar.viewshift.msg.selectShiftToDelete', 'Vui lòng chọn 1 ca trên cây để xóa.'));
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('common.confirmDelete', 'Bạn có chắc muốn xóa không?'),
      nzOkDanger: true,
      nzOnOk: async () => {
        try {
          const res = await this.service.delete(shift.shiftNo);
          const text = this.i18n.t(res.messageKey ?? '', res.success ? 'Xóa thành công!' : 'Xóa thất bại!');
          if (res.success) {
            this.message.success(text);
            this.currentShift.set(null);
            this.params.set([]);
            await this.loadShifts();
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
