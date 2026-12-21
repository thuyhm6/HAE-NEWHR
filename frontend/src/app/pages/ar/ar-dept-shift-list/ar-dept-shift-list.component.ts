import { formatDate } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzTreeNodeOptions } from 'ng-zorro-antd/core/tree';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalService } from 'ng-zorro-antd/modal';

import { I18nService } from '../../../i18n/i18n.service';
import { DeptTreeSelectComponent } from '../../../shared/dept-tree-select/dept-tree-select.component';
import { ArPersonalListService, AuthorizedDeptNode } from '../../ess/ar-personal-list/ar-personal-list.service';
import { ArDeptShiftListService } from './ar-dept-shift-list.service';

/**
 * Bảng chấm công (Excel) theo phòng ban (/report/ar/viewArDeptShiftList) - port từ
 * report/ar/viewArDeptShiftList.jsp (Hanwha_HAE). Thường mở trong khung bên phải của trung tâm báo cáo
 * (ar-reports-list). Bản gốc chỉ có điều kiện Phòng ban + Tháng và nút Xuất Excel (có hỏi xác nhận),
 * không có bảng kết quả -> trang chỉ gồm khối tìm kiếm.
 */
@Component({
  selector: 'app-ar-dept-shift-list',
  standalone: true,
  imports: [FormsModule, NzButtonModule, NzCardModule, NzDatePickerModule, NzIconModule, DeptTreeSelectComponent],
  templateUrl: './ar-dept-shift-list.component.html',
})
export class ArDeptShiftListComponent implements OnInit {
  private readonly service = inject(ArDeptShiftListService);
  private readonly deptService = inject(ArPersonalListService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  protected readonly i18n = inject(I18nService);

  protected readonly arMonth = signal<Date | null>(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  protected readonly selectedDeptCodes = signal<string[]>([]);
  protected readonly deptTreeNodes = signal<NzTreeNodeOptions[]>([]);
  protected readonly exporting = signal(false);

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    try {
      this.deptTreeNodes.set(this.buildDeptTree(await this.deptService.getAuthorizedDepartments()));
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    }
  }

  protected confirmExport(): void {
    const month = this.arMonth();
    if (!month) {
      this.message.warning(this.i18n.t('ess.viewMonthDetailList.msg.selectMonth', 'Vui lòng chọn tháng'));
      return;
    }
    // Bản gốc: ait:deptTree bắt buộc chọn phòng ban (START WITH DEPTNO)
    if (!this.selectedDeptCodes().length) {
      this.message.warning(this.i18n.t('alert.trans.message.selectDept', 'Xin chọn phòng ban'));
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('common.confirm', 'Xác nhận'),
      nzContent: this.i18n.t('adsl.msg.exportConfirm', 'Bạn có muốn xuất Excel không?'),
      nzOkText: this.i18n.t('common.exportExcel', 'Xuất Excel'),
      nzCancelText: this.i18n.t('common.cancel', 'Hủy'),
      nzOnOk: () => this.exportExcel(month),
    });
  }

  private async exportExcel(month: Date): Promise<void> {
    const arMonth = formatDate(month, 'yyyyMM', 'en-US');
    this.exporting.set(true);
    try {
      const blob = await this.service.exportExcel(arMonth, this.selectedDeptCodes().join(','));
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `DeptShift_${arMonth}.xlsx`;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      this.message.error(this.i18n.t('common.error', 'Lỗi'));
    } finally {
      this.exporting.set(false);
    }
  }

  private buildDeptTree(flatList: AuthorizedDeptNode[]): NzTreeNodeOptions[] {
    const nodeMap = new Map<string, NzTreeNodeOptions>();
    flatList.forEach((item) => nodeMap.set(item.id, { key: item.id, title: item.text, isLeaf: true }));
    const roots: NzTreeNodeOptions[] = [];
    flatList.forEach((item) => {
      const node = nodeMap.get(item.id)!;
      const parent = item.parent && item.parent !== '0' ? nodeMap.get(item.parent) : undefined;
      if (parent) {
        parent.isLeaf = false;
        parent.children = [...(parent.children ?? []), node];
      } else {
        roots.push(node);
      }
    });
    return roots;
  }
}
