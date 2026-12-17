import { Component, forwardRef, inject, input, output, signal } from '@angular/core';
import { ControlValueAccessor, FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzTreeNodeOptions } from 'ng-zorro-antd/core/tree';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTreeSelectModule } from 'ng-zorro-antd/tree-select';

import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../core/config/table-pagination.config';
import { I18nService } from '../../i18n/i18n.service';
import { buildDeptTree } from '../../pages/hrm/contract/contract-info.util';
import { EMP_OFFICE_LEFT, EMP_OFFICE_WORKING, EmpSearchInputService, EmpSearchRow } from './emp-search-input.service';

/**
 * Ô tìm kiếm "Mã nhân viên/Họ tên" dùng chung cho mọi màn hình.
 * - Dùng như input thường: [ngModel] / (ngModelChange) (giá trị = từ khóa gửi API).
 * - Nút kính lúp: tìm nhân viên đang làm theo từ khóa; nếu chỉ có 1 người -> điền luôn mã NV vào ô,
 *   ngược lại mở popup (lọc Mã NV/Họ tên, Bộ phận, Trạng thái) để chọn.
 * - Backend so khớp: UPPER(EMPID) LIKE %key% OR CONVERTTOUNSIGN(UPPER(LOCAL_NAME)) LIKE CONVERTTOUNSIGN(UPPER(%key%)).
 * - Enter trong ô nổi bọt lên form/host như input thường (trang tự xử lý tra cứu).
 */
@Component({
  selector: 'app-emp-search-input',
  standalone: true,
  imports: [
    FormsModule,
    NzButtonModule,
    NzIconModule,
    NzInputModule,
    NzModalModule,
    NzSelectModule,
    NzTableModule,
    NzTreeSelectModule,
  ],
  templateUrl: './emp-search-input.component.html',
  styleUrl: './emp-search-input.component.scss',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => EmpSearchInputComponent), multi: true }],
})
export class EmpSearchInputComponent implements ControlValueAccessor {
  private readonly service = inject(EmpSearchInputService);
  private readonly message = inject(NzMessageService);
  protected readonly i18n = inject(I18nService);

  /** id của ô nhập (theo tiền tố màn hình, vd. otl-keyword) để label for="..." trỏ tới. */
  readonly inputId = input<string>('');
  readonly placeholder = input<string>('');
  /** true chỉ dùng ở module Cài đặt hệ thống: cho phép tìm thấy tài khoản admin (EMPID 1111*). */
  readonly includeAdmin = input(false);
  /** Bắn ra khi người dùng chọn / tự áp dụng 1 nhân viên. */
  readonly picked = output<EmpSearchRow>();

  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;
  protected readonly statusWorking = EMP_OFFICE_WORKING;
  protected readonly statusLeft = EMP_OFFICE_LEFT;

  protected readonly value = signal('');
  protected readonly disabled = signal(false);
  protected readonly finding = signal(false);

  // Popup
  protected readonly visible = signal(false);
  protected readonly loading = signal(false);
  protected readonly popKeyword = signal('');
  protected readonly popDeptNo = signal<string | null>(null);
  protected readonly popStatus = signal<string>(EMP_OFFICE_WORKING);
  protected readonly rows = signal<EmpSearchRow[]>([]);
  protected readonly deptNodes = signal<NzTreeNodeOptions[]>([]);

  private onChange: (v: string) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  writeValue(value: unknown): void {
    this.value.set(value == null ? '' : String(value));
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
    this.onChange(v);
  }

  protected onBlur(): void {
    this.onTouched();
  }

  /** Bấm kính lúp: 1 kết quả -> áp dụng luôn, còn lại -> mở popup. */
  protected async find(): Promise<void> {
    if (this.disabled() || this.finding()) {
      return;
    }
    this.finding.set(true);
    try {
      const keyword = this.value().trim();
      // Mặc định chỉ tìm nhân viên đang làm; muốn xem người nghỉ việc thì đổi Trạng thái trong popup.
      const rows = await this.service.search({ keyword, status: EMP_OFFICE_WORKING, includeAdmin: this.includeAdmin() });
      if (rows?.length === 1) {
        this.apply(rows[0]);
        return;
      }
      this.popKeyword.set(keyword);
      this.popDeptNo.set(null);
      this.popStatus.set(EMP_OFFICE_WORKING);
      this.rows.set(rows ?? []);
      this.visible.set(true);
      void this.loadDepts();
    } catch {
      this.message.error(this.i18n.t('common.error', 'Lỗi'));
    } finally {
      this.finding.set(false);
    }
  }

  /** Tra cứu trong popup - nếu chỉ còn 1 nhân viên thì áp dụng luôn. */
  protected async popSearch(): Promise<void> {
    this.loading.set(true);
    try {
      const rows = await this.service.search({
        keyword: this.popKeyword(),
        deptNo: this.popDeptNo() || undefined,
        status: this.popStatus() || undefined,
        includeAdmin: this.includeAdmin(),
      });
      if (rows?.length === 1) {
        this.apply(rows[0]);
        return;
      }
      this.rows.set(rows ?? []);
      if (!rows?.length) {
        this.message.info(this.i18n.t('empSearch.msg.notFound', 'Không tìm thấy nhân viên'));
      }
    } catch {
      this.rows.set([]);
      this.message.error(this.i18n.t('common.error', 'Lỗi'));
    } finally {
      this.loading.set(false);
    }
  }

  protected apply(row: EmpSearchRow): void {
    this.value.set(row.empId);
    this.onChange(row.empId);
    this.picked.emit(row);
    this.visible.set(false);
  }

  protected close(): void {
    this.visible.set(false);
  }

  private async loadDepts(): Promise<void> {
    if (this.deptNodes().length) {
      return;
    }
    const depts = await this.service.getDepts().catch(() => []);
    this.deptNodes.set(buildDeptTree(depts));
  }
}
