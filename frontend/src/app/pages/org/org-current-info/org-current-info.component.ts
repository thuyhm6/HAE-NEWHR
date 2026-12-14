import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { NzTreeNodeOptions } from 'ng-zorro-antd/core/tree';
import { NzMessageService } from 'ng-zorro-antd/message';

import { I18nService } from '../../../i18n/i18n.service';
import { OrgChangeProcessService } from '../org-change-process.service';
import { OrgDeptTreePanelComponent } from '../org-dept-tree-panel/org-dept-tree-panel.component';
import { OrgCurrentDeptDetailComponent } from './org-current-dept-detail.component';

/**
 * Tổ chức hiện tại (/org/orgManage/viewCurrentOrgInfo) - port viewCurrentOrgInfo.jsp +
 * viewCurrentOrgDetailInfo.jsp dự án cũ: cây HR_DEPARTMENT (getDeptTreeForCurrent) bên trái, bấm phòng
 * ban hiện thông tin phòng ban + nhân viên bên phải; lúc mở trang hiện phòng ban gốc (DEPTNO rỗng).
 */
@Component({
  selector: 'app-org-current-info',
  standalone: true,
  imports: [CommonModule, OrgDeptTreePanelComponent, OrgCurrentDeptDetailComponent],
  templateUrl: './org-current-info.component.html',
  styleUrl: './org-current-info.component.scss',
})
export class OrgCurrentInfoComponent implements OnInit {
  private readonly service = inject(OrgChangeProcessService);
  private readonly message = inject(NzMessageService);
  protected readonly i18n = inject(I18nService);

  protected readonly treeNodes = signal<NzTreeNodeOptions[]>([]);
  protected readonly loadingTree = signal(false);
  protected readonly selectedDeptNo = signal<string | null>(null);

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    this.loadingTree.set(true);
    try {
      this.treeNodes.set(this.service.buildDeptTree((await this.service.getCurrentOrgTree()) ?? []));
    } catch {
      this.treeNodes.set([]);
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.loadingTree.set(false);
    }
  }

  protected onDeptClick(deptNo: string): void {
    this.selectedDeptNo.set(deptNo);
  }
}
