import { CommonModule } from '@angular/common';
import { Component, effect, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzTreeNodeKey, NzTreeNodeOptions } from 'ng-zorro-antd/core/tree';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzRadioModule } from 'ng-zorro-antd/radio';
import { NzFormatEmitEvent, NzTreeModule } from 'ng-zorro-antd/tree';

import { I18nService } from '../../../i18n/i18n.service';
import { collectAllTreeKeys } from '../org-tree.util';

/**
 * Cây phòng ban bên trái của viewCurrentOrgInfo / viewHistoryOrgInfo - port phần zTree (ait:deptTreeResume)
 * dự án cũ: ô "Phòng ban" + nút Tra cứu (mở các nhánh chứa phòng ban khớp tên), radio Mở tất cả / Đóng tất
 * cả, mặc định chỉ mở cấp 1. Nội dung riêng của từng trang (vd. radio Phòng ban hiện tại / Gồm phòng ban
 * dưới) chèn qua <ng-content>.
 */
@Component({
  selector: 'app-org-dept-tree-panel',
  standalone: true,
  imports: [CommonModule, FormsModule, NzButtonModule, NzIconModule, NzInputModule, NzRadioModule, NzTreeModule],
  templateUrl: './org-dept-tree-panel.component.html',
  styleUrl: './org-dept-tree-panel.component.scss',
})
export class OrgDeptTreePanelComponent {
  readonly nodes = input<NzTreeNodeOptions[]>([]);
  readonly loading = input(false);
  readonly selectedKey = input<string | null>(null);
  /** Tiền tố id phần tử HTML của trang cha (tránh trùng id giữa các màn). */
  readonly idPrefix = input('odtp');
  readonly deptClick = output<string>();

  private readonly message = inject(NzMessageService);
  protected readonly i18n = inject(I18nService);

  protected keyword = '';
  protected readonly searchValue = signal('');
  protected readonly expandedKeys = signal<NzTreeNodeKey[]>([]);
  protected readonly expandMode = signal<'open' | 'close' | null>(null);

  constructor() {
    // Dữ liệu cây mới: chỉ mở các node gốc (bản cũ: open = DEPT_LEVEL <= 1).
    effect(() => {
      const roots = this.nodes();
      this.expandedKeys.set(roots.map((n) => n.key));
      this.searchValue.set('');
      this.expandMode.set(null);
    });
  }

  protected search(): void {
    const kw = this.keyword.trim();
    if (!kw) {
      this.message.info(this.i18n.t('org.title.INPUT_SELECTINFO', 'Xin nhập thông tin tìm kiếm'));
      return;
    }
    this.searchValue.set(kw);
  }

  protected onExpandModeChange(mode: 'open' | 'close'): void {
    this.expandMode.set(mode);
    this.searchValue.set('');
    this.expandedKeys.set(mode === 'open' ? collectAllTreeKeys(this.nodes()) : []);
  }

  protected onClick(event: NzFormatEmitEvent): void {
    const key = event.node?.key;
    if (key) this.deptClick.emit(String(key));
  }
}
