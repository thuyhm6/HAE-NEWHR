import { CommonModule, formatDate } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzTreeNodeOptions } from 'ng-zorro-antd/core/tree';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzRadioModule } from 'ng-zorro-antd/radio';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTreeSelectModule } from 'ng-zorro-antd/tree-select';

import { I18nService } from '../../../i18n/i18n.service';
import { ShiftEmpPickerComponent } from '../../../shared/shift-emp-picker/shift-emp-picker.component';
import { ShiftEmpRow } from '../../../shared/shift-emp-picker/shift-emp-picker.service';
import { buildDeptTree } from '../../hrm/contract/contract-info.util';
import { ArPersonalListService, SyCodeOption } from '../../ess/ar-personal-list/ar-personal-list.service';
import {
  AddEmpShiftService,
  CLASS_SHIFT_PARENT_CODE,
  DOWNLOAD_TEMPLATE_URL,
  EmpShiftOption,
  EmpShiftSavePayload,
  EmpShiftType,
} from './add-emp-shift.service';

/**
 * Xếp ca nhân viên - port ar/attendanceMintenance/addEmpShiftView.jsp dự án cũ.
 * - Kiểu xếp ca: theo nhân viên / phòng ban (+ gồm phòng ban con) / nhóm động / tổ (SY_CODE 400223).
 * - Khoảng ngày xếp ca, bảng ca bên trái -> danh sách ca luân phiên bên phải (thêm / xóa / lên / xuống).
 * - Nút: Lưu, Bản mẫu, Chèn file (import), Xuất Excel theo khoảng ngày.
 */
@Component({
  selector: 'app-add-emp-shift',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NzButtonModule,
    NzCardModule,
    NzCheckboxModule,
    NzDatePickerModule,
    NzIconModule,
    NzModalModule,
    NzRadioModule,
    NzSelectModule,
    NzTreeSelectModule,
    ShiftEmpPickerComponent,
  ],
  templateUrl: './add-emp-shift.component.html',
  styleUrl: './add-emp-shift.component.scss',
})
export class AddEmpShiftComponent implements OnInit {
  private readonly service = inject(AddEmpShiftService);
  private readonly codeService = inject(ArPersonalListService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  protected readonly i18n = inject(I18nService);

  protected readonly downloadTemplateUrl = DOWNLOAD_TEMPLATE_URL;

  protected readonly type = signal<EmpShiftType>('EMPLOYEE');
  protected readonly fromDate = signal<Date | null>(null);
  protected readonly toDate = signal<Date | null>(null);

  // Theo nhân viên: danh sách người đã chọn (hiển thị chữ đỏ, bấm để xóa như bản cũ).
  protected readonly chosenEmps = signal<ShiftEmpRow[]>([]);
  protected readonly pickerVisible = signal(false);
  // Theo phòng ban.
  protected readonly deptNo = signal<string | null>(null);
  protected readonly includeSubDept = signal(false);
  protected readonly deptTreeNodes = signal<NzTreeNodeOptions[]>([]);
  // Theo nhóm động / tổ.
  protected readonly dynamicGroupNo = signal<string | null>(null);
  protected readonly dynamicGroups = signal<EmpShiftOption[]>([]);
  protected readonly classShiftNo = signal<string | null>(null);
  protected readonly classOptions = signal<SyCodeOption[]>([]);

  // Bảng ca: bên trái = tất cả ca, bên phải = ca luân phiên (cho phép trùng, có thứ tự).
  protected readonly shifts = signal<EmpShiftOption[]>([]);
  protected readonly selectedShifts = signal<EmpShiftOption[]>([]);
  protected readonly leftActive = signal<number>(-1);
  protected readonly rightActive = signal<number>(-1);

  protected readonly saving = signal(false);
  protected readonly exporting = signal(false);

  // Import Excel.
  protected readonly importModalVisible = signal(false);
  protected readonly importFile = signal<File | null>(null);
  protected readonly importing = signal(false);

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    const [options, depts, classes] = await Promise.all([
      this.service.getOptions().catch(() => ({ shifts: [], dynamicGroups: [] })),
      this.codeService.getAuthorizedDepartments().catch(() => []),
      this.codeService.getCodeList(CLASS_SHIFT_PARENT_CODE).catch(() => []),
    ]);
    this.shifts.set(options.shifts ?? []);
    this.dynamicGroups.set(options.dynamicGroups ?? []);
    this.deptTreeNodes.set(buildDeptTree(depts));
    this.classOptions.set(classes);
  }

  protected codeLabel(opt: SyCodeOption): string {
    return opt.nameVi || opt.codeName || opt.codeNo;
  }

  // ── Chọn nhân viên ──────────────────────────────────────────────────

  protected openPicker(): void {
    this.pickerVisible.set(true);
  }

  /** Gộp người mới chọn vào danh sách, bỏ trùng (giống temp_personId bản cũ). */
  protected onPicked(rows: ShiftEmpRow[]): void {
    const existing = new Set(this.chosenEmps().map((e) => e.personId));
    this.chosenEmps.set([...this.chosenEmps(), ...rows.filter((r) => !existing.has(r.personId))]);
  }

  protected removeEmp(emp: ShiftEmpRow): void {
    this.modal.confirm({
      nzTitle: this.i18n.t('hrm.alert.empinfo.Sure.delete', 'Đồng ý Xóa không?'),
      nzOnOk: () => this.chosenEmps.set(this.chosenEmps().filter((e) => e.personId !== emp.personId)),
    });
  }

  // ── Bảng ca ─────────────────────────────────────────────────────────

  protected addShift(index = this.leftActive()): void {
    const shift = this.shifts()[index];
    if (shift) {
      this.selectedShifts.set([...this.selectedShifts(), shift]);
    }
  }

  protected removeShift(): void {
    const index = this.rightActive();
    const list = [...this.selectedShifts()];
    if (index < 0 || index >= list.length) {
      return;
    }
    list.splice(index, 1);
    this.selectedShifts.set(list);
    // Bản cũ: sau khi xóa chọn dòng phía trên.
    this.rightActive.set(list.length ? Math.max(index - 1, 0) : -1);
  }

  protected moveShift(step: -1 | 1): void {
    const index = this.rightActive();
    const list = [...this.selectedShifts()];
    const target = index + step;
    if (index < 0 || target < 0 || target >= list.length) {
      this.message.warning(
        step < 0
          ? this.i18n.t('ar.alert.message.addempshift.noup', 'Không thể chuyển lên')
          : this.i18n.t('ar.alert.message.addempshift.nodown', 'Không thể chuyển xuống'),
      );
      return;
    }
    [list[index], list[target]] = [list[target], list[index]];
    this.selectedShifts.set(list);
    this.rightActive.set(target);
  }

  // ── Lưu ─────────────────────────────────────────────────────────────

  private toApiDate(value: Date | null): string {
    return value ? formatDate(value, 'dd/MM/yyyy', 'en-US') : '';
  }

  /** Kiểm tra giống bản cũ trước khi gửi (backend vẫn kiểm tra lại). */
  private validate(): boolean {
    const from = this.fromDate();
    const to = this.toDate();
    if (!from || !to) {
      this.message.warning(
        this.i18n.t('ar.alert.message.viewCompanyCalendar.datenull', 'Thời gian bắt đầu hoặc kết thúc không được trống!'),
      );
      return false;
    }
    if (formatDate(to, 'yyyyMMdd', 'en-US') < formatDate(from, 'yyyyMMdd', 'en-US')) {
      this.message.warning(
        this.i18n.t('ar.alert.message.viewCompanyCalendar.endafterstart', 'Thời gian kết thúc nên lớn hơn thời gian bắt đầu'),
      );
      return false;
    }
    const checks: Record<EmpShiftType, [boolean, string, string]> = {
      EMPLOYEE: [this.chosenEmps().length > 0, 'ar.alert.message.addempshift.chooseperson', 'Lựa chọn nhân viên'],
      DEPARTMENT: [!!this.deptNo(), 'ar.alert.message.addempshift.choosedept', 'Xin chọn phòng ban'],
      GROUP: [!!this.dynamicGroupNo(), 'ar.alert.message.addempshift.choosedynamicgroup', 'Xin chọn NV đặc thù'],
      CLASS: [!!this.classShiftNo(), 'ar.addEmpShiftView.QINGXUANZEBANZU.b', 'Xin chọn ca làm'],
    };
    const [ok, key, fallback] = checks[this.type()];
    if (!ok) {
      this.message.warning(this.i18n.t(key, fallback));
      return false;
    }
    if (!this.selectedShifts().length) {
      this.message.warning(this.i18n.t('ar.addEmpShiftView.QINGXUANZEBANZU.b', 'Xin chọn ca làm'));
      return false;
    }
    return true;
  }

  protected async submit(): Promise<void> {
    if (!this.validate()) {
      return;
    }
    const type = this.type();
    const payload: EmpShiftSavePayload = {
      type,
      fromDate: this.toApiDate(this.fromDate()),
      toDate: this.toApiDate(this.toDate()),
      shiftNos: this.selectedShifts().map((s) => s.code),
      personIds: type === 'EMPLOYEE' ? this.chosenEmps().map((e) => e.personId) : undefined,
      deptNo: type === 'DEPARTMENT' ? this.deptNo() ?? undefined : undefined,
      includeSubDept: type === 'DEPARTMENT' ? this.includeSubDept() : undefined,
      dynamicGroupNo: type === 'GROUP' ? this.dynamicGroupNo() ?? undefined : undefined,
      classShiftNo: type === 'CLASS' ? this.classShiftNo() ?? undefined : undefined,
    };
    this.saving.set(true);
    try {
      const res = await this.service.save(payload);
      if (res.success) {
        // Bản cũ: "Lưu thành công! Sếp ca thành công {count} Người。" (kiểu tổ chỉ báo lưu thành công).
        let text = this.i18n.t('ar.alert.message.addempshift.success', 'Lưu thành công!');
        if (res.count !== undefined && res.count !== null) {
          text += ` ${this.i18n.t('ar.addEmpShiftView.YICHENGGONGPAIBAN.b', 'Sếp ca thành công')} ${res.count} ${this.i18n.t('hrm.empinfo.people', 'Người')}`;
        }
        this.message.success(text);
      } else {
        this.message.error(
          res.messageKey
            ? this.i18n.t(res.messageKey, res.message || 'Xếp ca thất bại')
            : res.message || this.i18n.t('ar.alert.message.addempshift.fail', 'Xếp ca thất bại'),
        );
      }
    } catch {
      this.message.error(this.i18n.t('ar.alert.message.addempshift.fail', 'Xếp ca thất bại'));
    } finally {
      this.saving.set(false);
    }
  }

  // ── Xuất Excel ──────────────────────────────────────────────────────

  protected async exportExcel(): Promise<void> {
    const from = this.fromDate();
    const to = this.toDate();
    if (!from || !to) {
      this.message.warning(
        this.i18n.t('ar.addEmpShiftView.QINGXUANZEKAISHIJIESHUSHIJIAN.b', 'Xin chọn thời gian bắt đầu và kết thúc'),
      );
      return;
    }
    this.exporting.set(true);
    try {
      const blob = await this.service.exportExcel(this.toApiDate(from), this.toApiDate(to));
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `EmpShift_${formatDate(from, 'yyyyMMdd', 'en-US')}_${formatDate(to, 'yyyyMMdd', 'en-US')}.xlsx`;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      this.message.error(this.i18n.t('common.error', 'Lỗi'));
    } finally {
      this.exporting.set(false);
    }
  }

  // ── Import Excel ────────────────────────────────────────────────────

  protected openImportModal(): void {
    this.importFile.set(null);
    this.importModalVisible.set(true);
  }

  protected closeImportModal(): void {
    this.importModalVisible.set(false);
  }

  protected onImportFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.importFile.set(input.files && input.files.length ? input.files[0] : null);
  }

  protected async submitImport(): Promise<void> {
    const file = this.importFile();
    if (!file) {
      return;
    }
    this.importing.set(true);
    try {
      const res = await this.service.importTemplate(file);
      this.importModalVisible.set(false);
      if (res.success) {
        this.message.success(res.message || this.i18n.t('common.importSuccess', 'Import thành công!'));
      } else {
        const detail = res.errors?.length ? `: ${res.errors.slice(0, 5).join('; ')}` : '';
        this.message.warning((res.message || this.i18n.t('common.importPartialError', 'Import hoàn tất nhưng có lỗi.')) + detail, {
          nzDuration: 8000,
        });
      }
    } catch {
      this.message.error(this.i18n.t('common.error', 'Lỗi'));
    } finally {
      this.importing.set(false);
    }
  }
}
