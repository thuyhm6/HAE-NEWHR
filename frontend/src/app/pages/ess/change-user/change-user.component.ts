import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';

import { I18nService } from '../../../i18n/i18n.service';
import { ChangeUserService } from './change-user.service';
import { EmpSearchRow } from '../../../shared/emp-search-input/emp-search-input.service';
import { EmpSearchInputComponent } from '../../../shared/emp-search-input/emp-search-input.component';

/**
 * Đổi người dùng đang thao tác (giả lập đăng nhập bằng người khác, dùng cho
 * hỗ trợ/ kiểm thử) - port lại từ ess/change/changeUser.html (Thymeleaf, đã
 * xoá) sang Angular + NG-ZORRO. Chọn nhân viên bằng
 * app-emp-search-input dùng chung.
 */
@Component({
  selector: 'app-change-user',
  standalone: true,
  imports: [CommonModule, FormsModule, NzButtonModule, NzCardModule, NzIconModule, NzModalModule, EmpSearchInputComponent],
  templateUrl: './change-user.component.html',
  styleUrl: './change-user.component.scss',
})
export class ChangeUserComponent {
  private readonly service = inject(ChangeUserService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  protected readonly i18n = inject(I18nService);

  protected readonly changing = signal(false);
  protected readonly selected = signal<EmpSearchRow | null>(null);
  protected readonly selectedLabel = computed(() => {
    const emp = this.selected();
    return emp ? `${emp.empId} - ${emp.localName}${emp.deptName ? ' (' + emp.deptName + ')' : ''}` : '';
  });

  confirmChange(): void {
    const selected = this.selected();
    if (!selected) {
      this.message.warning(this.i18n.t('ess.changeUser.noEmpSelected', 'Vui lòng chọn nhân viên!'));
      return;
    }
    const label = `${selected.empId} - ${selected.localName}`;

    this.modal.confirm({
      nzTitle: this.i18n.t('ess.changeUser.confirm', 'Bạn có chắc chắn muốn thay đổi người dùng?'),
      nzContent: label,
      nzOnOk: () => this.doChange(selected.personId),
    });
  }

  private async doChange(personId: string): Promise<void> {
    this.changing.set(true);
    try {
      await this.service.changeUser(personId);
      this.message.success(this.i18n.t('ess.changeUser.success', 'Thay đổi người dùng thành công!'));
      setTimeout(() => window.location.reload(), 800);
    } catch (err: unknown) {
      const httpError = err as { error?: { error?: string } };
      this.message.error(httpError?.error?.error || this.i18n.t('ess.changeUser.error', 'Thay đổi người dùng thất bại!'));
    } finally {
      this.changing.set(false);
    }
  }
}
