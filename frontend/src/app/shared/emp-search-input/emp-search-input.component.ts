import { Component, ElementRef, booleanAttribute, forwardRef, inject, input, output, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';

import { I18nService } from '../../i18n/i18n.service';
import { EMP_OFFICE_WORKING, EmpSearchInputService, EmpSearchRow } from './emp-search-input.service';
import { EmpSearchModalComponent } from './emp-search-modal.component';

/**
 * Ô tìm kiếm "Mã nhân viên/Họ tên" dùng chung cho mọi màn hình.
 * - Nút kính lúp: tìm nhân viên đang làm theo từ khóa; nếu chỉ có 1 người -> áp dụng luôn,
 *   ngược lại mở popup (lọc Mã NV/Họ tên, Bộ phận, Trạng thái) để chọn.
 * - Backend so khớp: UPPER(EMPID) LIKE %key% OR CONVERTTOUNSIGN(UPPER(LOCAL_NAME)) LIKE CONVERTTOUNSIGN(UPPER(%key%)).
 *
 * Hai kiểu dùng:
 * 1. Ô LỌC (mặc định): [ngModel] / (ngModelChange) như input thường (giá trị = từ khóa gửi API).
 *    Enter nổi bọt lên form/host để trang tự tra cứu.
 * 2. Ô CHỌN NHÂN VIÊN trong form / dòng thêm mới: thuộc tính `pickMode`.
 *    [ngModel] chỉ để hiển thị nhân viên đang chọn (mã NV hoặc nhãn); trang nhận kết quả qua (picked) / (cleared).
 *    Enter = bấm kính lúp. Gõ dở mà không chọn ai thì trả về nhân viên đang chọn, xóa trắng ô thì bắn (cleared).
 */
@Component({
  selector: 'app-emp-search-input',
  standalone: true,
  imports: [NzButtonModule, NzIconModule, NzInputModule, EmpSearchModalComponent],
  templateUrl: './emp-search-input.component.html',
  styleUrl: './emp-search-input.component.scss',
  host: { '(focusout)': 'onFocusOut($event)' },
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => EmpSearchInputComponent), multi: true }],
})
export class EmpSearchInputComponent implements ControlValueAccessor {
  private readonly service = inject(EmpSearchInputService);
  private readonly message = inject(NzMessageService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly i18n = inject(I18nService);

  /** id của ô nhập (theo tiền tố màn hình, vd. otl-keyword) để label for="..." trỏ tới. */
  readonly inputId = input<string>('');
  readonly placeholder = input<string>('');
  /** true chỉ dùng ở module Cài đặt hệ thống: cho phép tìm thấy tài khoản admin (EMPID 1111*). */
  readonly includeAdmin = input(false, { transform: booleanAttribute });
  /** Chỉ tìm nhân viên thuộc phòng ban người đăng nhập được phân quyền (form thêm mới / tạo đơn). */
  readonly authorizedOnly = input(false, { transform: booleanAttribute });
  /** Ô chọn nhân viên trong form (xem mô tả component). */
  readonly pickMode = input(false, { transform: booleanAttribute });
  /** 'small' chỉ dùng trong ô bảng. */
  readonly size = input<'default' | 'small'>('default');
  /** Tô viền đỏ khi bắt buộc chọn mà chưa chọn. */
  readonly invalid = input(false, { transform: booleanAttribute });
  /** Bắn ra khi người dùng chọn / tự áp dụng 1 nhân viên. */
  readonly picked = output<EmpSearchRow>();
  /** pickMode: người dùng xóa trắng ô = bỏ chọn nhân viên. */
  readonly cleared = output<void>();

  protected readonly value = signal('');
  protected readonly disabled = signal(false);
  protected readonly finding = signal(false);
  /** Dữ liệu mở popup; null = đang đóng. */
  protected readonly popup = signal<{ keyword: string; rows: EmpSearchRow[] } | null>(null);

  /** pickMode: giá trị trang cha đang giữ (nhân viên đã chọn). */
  private committed = '';
  private onChange: (v: string) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  writeValue(value: unknown): void {
    this.committed = value == null ? '' : String(value);
    this.value.set(this.committed);
  }

  registerOnChange(fn: (v: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled.set(isDisabled);
  }

  protected onInput(v: string): void {
    this.value.set(v);
    if (!this.pickMode()) {
      this.onChange(v);
    }
  }

  protected onBlur(): void {
    this.onTouched();
  }

  protected onEnter(event: Event): void {
    if (!this.pickMode()) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    void this.find();
  }

  /** pickMode: rời khỏi ô mà không tìm/chọn -> chốt lại giá trị (bấm kính lúp vẫn tính là còn trong ô). */
  protected onFocusOut(event: FocusEvent): void {
    if (this.finding() || this.popup() || this.host.nativeElement.contains(event.relatedTarget as Node | null)) {
      return;
    }
    this.settle();
  }

  /** Bấm kính lúp (trang cha cũng có thể gọi trực tiếp): 1 kết quả -> áp dụng luôn, còn lại -> mở popup. */
  async find(): Promise<void> {
    if (this.disabled() || this.finding()) {
      return;
    }
    this.finding.set(true);
    try {
      const text = this.value().trim();
      // pickMode: ô đang hiển thị nhân viên đã chọn (chưa gõ gì mới) -> mở danh sách để đổi người khác.
      const keyword = this.pickMode() && text === this.committed.trim() ? '' : text;
      // Mặc định chỉ tìm nhân viên đang làm; muốn xem người nghỉ việc thì đổi Trạng thái trong popup.
      const rows = await this.service.search({
        keyword,
        status: EMP_OFFICE_WORKING,
        includeAdmin: this.includeAdmin(),
        authorizedOnly: this.authorizedOnly(),
      });
      if (keyword && rows?.length === 1) {
        this.apply(rows[0]);
        return;
      }
      this.popup.set({ keyword, rows: rows ?? [] });
    } catch {
      this.message.error(this.i18n.t('common.error', 'Lỗi'));
    } finally {
      this.finding.set(false);
    }
  }

  protected apply(row: EmpSearchRow): void {
    this.popup.set(null);
    if (this.pickMode()) {
      // Trang cha cập nhật [ngModel] theo nhân viên vừa chọn (hoặc giữ nguyên nếu từ chối).
      this.value.set(this.committed);
    } else {
      this.value.set(row.empId);
      this.onChange(row.empId);
    }
    this.picked.emit(row);
  }

  protected close(): void {
    this.popup.set(null);
    this.settle();
  }

  private settle(): void {
    if (!this.pickMode() || this.value() === this.committed) {
      return;
    }
    const isCleared = !this.value().trim();
    this.value.set(this.committed);
    if (isCleared) {
      this.cleared.emit();
    }
  }
}
