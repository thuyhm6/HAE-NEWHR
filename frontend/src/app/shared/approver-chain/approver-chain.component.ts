import { Component, inject, input, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';

import { I18nService } from '../../i18n/i18n.service';
import {
  APPROV_TYPE_APPROVAL,
  APPROV_TYPE_NOTICE,
  ApproverChainItem,
  newApproverKey,
} from './approver-chain.service';
import { EmpSearchRow } from '../emp-search-input/emp-search-input.service';
import { EmpSearchInputComponent } from '../emp-search-input/emp-search-input.component';

/**
 * Bảng dây chuyền người duyệt dùng chung cho các form xin phép ESS - port
 * bảng addApply*Affirm_list ở các JSP Hanwha_HAE (viewSSTApplyAttendance,
 * viewSSTOtApplyInfo(Tx), viewAbnormalApplyByAnyApprover): cột STT / Người
 * duyệt / Mã NV / Phòng ban / Chức trách / Loại duyệt / (+)(-). Dòng thêm tay
 * chọn nhân viên bằng app-emp-search-input (thay viewAddAffirmList).
 */
@Component({
  selector: 'app-approver-chain',
  standalone: true,
  imports: [FormsModule, NzButtonModule, NzIconModule, NzInputModule, NzSelectModule, NzTableModule, EmpSearchInputComponent],
  templateUrl: './approver-chain.component.html',
  styleUrl: './approver-chain.component.scss',
})
export class ApproverChainComponent {
  protected readonly i18n = inject(I18nService);

  /** Danh sách người duyệt (two-way binding: [(approvers)]) */
  readonly approvers = model<ApproverChainItem[]>([]);
  /** Tiền tố id phần tử để tránh trùng id khi nhúng vào trang cha */
  readonly idPrefix = input('apc');

  protected readonly APPROV_TYPE_APPROVAL = APPROV_TYPE_APPROVAL;
  protected readonly APPROV_TYPE_NOTICE = APPROV_TYPE_NOTICE;

  private emptyRow(): ApproverChainItem {
    return {
      key: newApproverKey(),
      personId: '',
      empId: '',
      localName: '',
      deptName: '',
      positionName: '',
      approvType: APPROV_TYPE_APPROVAL,
      fromDefault: false,
    };
  }

  /** (+) ở tiêu đề: chèn 1 dòng lên đầu (addRowBy*First) */
  addFirst(): void {
    this.approvers.set([this.emptyRow(), ...this.approvers()]);
  }

  /** (+) trên dòng: chèn 1 dòng ngay sau dòng hiện tại (addRowBy*) */
  addAfter(key: string): void {
    const list = [...this.approvers()];
    const idx = list.findIndex((a) => a.key === key);
    list.splice(idx + 1, 0, this.emptyRow());
    this.approvers.set(list);
  }

  remove(key: string): void {
    this.approvers.set(this.approvers().filter((a) => a.key !== key));
  }

  private patch(key: string, patch: Partial<ApproverChainItem>): void {
    this.approvers.set(this.approvers().map((a) => (a.key === key ? { ...a, ...patch } : a)));
  }

  onTypeChange(key: string, approvType: string): void {
    this.patch(key, { approvType });
  }

  clear(key: string): void {
    this.patch(key, { empId: '', personId: '', localName: '', deptName: '', positionName: '' });
  }

  select(key: string, emp: EmpSearchRow): void {
    this.patch(key, {
      personId: emp.personId ?? '',
      empId: emp.empId ?? '',
      localName: emp.localName ?? '',
      deptName: emp.deptName ?? '',
      positionName: emp.positionName ?? '',
    });
  }
}
