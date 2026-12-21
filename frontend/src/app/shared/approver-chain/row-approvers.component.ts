import { Component, inject, input, model, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzSelectModule } from 'ng-zorro-antd/select';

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
 * Dây chuyền người duyệt dạng gọn nằm trong 1 ô của bảng (mỗi dòng dữ liệu 1 dây
 * chuyền) - port bảng addApply*Affirm_list_{index} ở các JSP xin phép hàng loạt
 * Hanwha_HAE (viewAttendanceExForBatchInfoList, viewApplyOtLBatchByAnyApproverList,
 * viewApplyOTBatchInfoHAE): STT | Họ tên/Chức vụ/Phòng ban | Mã NV (Enter tra cứu)
 * | Loại duyệt | (+)(-). Dùng chung ApproverChainService/ApproverChainItem với
 * ApproverChainComponent (bản dạng bảng đầy đủ cho form 1 đơn).
 */
@Component({
  selector: 'app-row-approvers',
  standalone: true,
  imports: [FormsModule, NzButtonModule, NzIconModule, NzInputModule, NzSelectModule, EmpSearchInputComponent],
  template: `
    <div class="rap-list">
      @for (a of approvers(); track a.key; let idx = $index) {
        <div class="rap-line">
          <span class="rap-level">{{ idx + 1 }}</span>
          <input nz-input nzSize="small" class="rap-info" [value]="infoText(a)" disabled />
          <app-emp-search-input
            class="rap-emp"
            pickMode
            size="small"
            [inputId]="idPrefix() + '-emp-' + idx"
            [invalid]="!a.personId"
            [ngModel]="a.empId"
            (picked)="select(a.key, $event)"
            (cleared)="clear(a.key)"
          />
          <nz-select nzSize="small" class="rap-type" [attr.id]="idPrefix() + '-type-' + idx" [ngModel]="a.approvType" (ngModelChange)="patch(a.key, { approvType: $event })">
            <nz-option [nzValue]="APPROV_TYPE_APPROVAL" [nzLabel]="i18n.t('hr.contract.title.shenpi', 'Phê duyệt')"></nz-option>
            <nz-option [nzValue]="APPROV_TYPE_NOTICE" [nzLabel]="i18n.t('ess.infoApply.gonggao', 'Thông báo')"></nz-option>
          </nz-select>
          <button nz-button nzSize="small" nzShape="circle" type="button" [title]="i18n.t('button.add', 'Thêm mới')" (click)="addAfter(a.key)">
            <span nz-icon nzType="plus"></span>
          </button>
          <button nz-button nzSize="small" nzShape="circle" nzDanger type="button" [title]="i18n.t('button.delete', 'Xóa')" (click)="remove(a.key)">
            <span nz-icon nzType="minus"></span>
          </button>
        </div>
      } @empty {
        <button nz-button nzSize="small" nzShape="circle" type="button" [attr.id]="idPrefix() + '-add-btn'" [title]="i18n.t('button.add', 'Thêm mới')" (click)="addAfter(null)">
          <span nz-icon nzType="plus"></span>
        </button>
      }
    </div>
  `,
  styles: [
    `
      .rap-list {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .rap-line {
        display: flex;
        align-items: center;
        gap: 4px;
      }
      .rap-level {
        flex: 0 0 18px;
        text-align: center;
      }
      .rap-info {
        flex: 1;
        min-width: 120px;
      }
      .rap-emp {
        flex: 0 0 120px;
      }
      .rap-type {
        flex: 0 0 105px;
      }
    `,
  ],
})
export class RowApproversComponent {
  protected readonly i18n = inject(I18nService);

  /** Danh sách người duyệt của dòng (two-way binding: [(approvers)]) */
  readonly approvers = model<ApproverChainItem[]>([]);
  /** Tiền tố id phần tử (nên chứa khóa dòng) để tránh trùng id giữa các dòng */
  readonly idPrefix = input('rap');
  /** Bắn ra mỗi khi người dùng sửa dây chuyền (trang cha dùng để tự tick chọn dòng) */
  readonly edited = output<void>();

  protected readonly APPROV_TYPE_APPROVAL = APPROV_TYPE_APPROVAL;
  protected readonly APPROV_TYPE_NOTICE = APPROV_TYPE_NOTICE;

  /** Họ tên/Chức vụ/Phòng ban - giống ô InfoEMPINFO* ở JSP cũ */
  infoText(a: ApproverChainItem): string {
    return a.personId ? [a.localName, a.positionName, a.deptName].map((v) => v ?? '').join('/') : '';
  }

  private update(list: ApproverChainItem[]): void {
    this.approvers.set(list);
    this.edited.emit();
  }

  addAfter(key: string | null): void {
    const list = [...this.approvers()];
    const idx = key ? list.findIndex((a) => a.key === key) : -1;
    list.splice(idx + 1, 0, {
      key: newApproverKey(),
      personId: '',
      empId: '',
      localName: '',
      deptName: '',
      positionName: '',
      approvType: APPROV_TYPE_APPROVAL,
      fromDefault: false,
    });
    this.update(list);
  }

  remove(key: string): void {
    this.update(this.approvers().filter((a) => a.key !== key));
  }

  patch(key: string, patch: Partial<ApproverChainItem>): void {
    this.update(this.approvers().map((a) => (a.key === key ? { ...a, ...patch } : a)));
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
