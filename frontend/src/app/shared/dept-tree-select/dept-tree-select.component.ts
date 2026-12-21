import { Component, booleanAttribute, computed, effect, forwardRef, inject, input, signal, viewChild } from '@angular/core';
import { ControlValueAccessor, FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';
import { NzFormatEmitEvent, NzTreeNode, NzTreeNodeOptions } from 'ng-zorro-antd/core/tree';
import { NzTreeSelectComponent, NzTreeSelectModule } from 'ng-zorro-antd/tree-select';

import { I18nService } from '../../i18n/i18n.service';
import { DeptTreeSelectService, OrgTreeDept } from './dept-tree-select.service';
import { mergeDeptTree } from './dept-tree.util';

/**
 * Ô chọn bộ phận (tick nhiều) dùng chung cho điều kiện tìm kiếm.
 * - Cây hiển thị phân cấp như "Cây sơ đồ tổ chức" (/org/orgManage/viewCurrentOrgInfo), chỉ gồm phòng ban trong [nodes].
 * - Tick / bỏ tick bộ phận cha thì toàn bộ bộ phận con theo cùng; sau đó vẫn bỏ tick riêng từng bộ phận con được
 *   (bộ phận cha giữ nguyên tick = chỉ lấy nhân viên thuộc trực tiếp bộ phận cha).
 * - Giá trị trả ra là ĐỦ các bộ phận đang tick (nz-tree-select mặc định chỉ trả bộ phận cha), nên SQL chỉ cần lọc
 *   INSTR(',' || deptNos || ',', ...), không cần CONNECT BY lấy phòng ban con.
 * - Mặc định giá trị là string[]; thêm thuộc tính csv để nhận chuỗi "a,b,c" (không chọn = null).
 */
@Component({
  selector: 'app-dept-tree-select',
  standalone: true,
  imports: [FormsModule, NzTreeSelectModule],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => DeptTreeSelectComponent), multi: true }],
  template: `
    <nz-tree-select
      nzCheckable
      nzCheckStrictly
      nzShowSearch
      nzAllowClear
      [nzSize]="size()"
      [nzNodes]="tree().nodes"
      [nzExpandedKeys]="rootKeys()"
      [nzMaxTagCount]="1"
      [nzDropdownMatchSelectWidth]="false"
      [nzDropdownStyle]="dropdownStyle"
      [nzPlaceHolder]="placeholder() ?? i18n.t('common.all', 'Tất cả')"
      [nzDisabled]="disabled()"
      [ngModel]="checked()"
      (ngModelChange)="onCheckedChange($event)"
      [ngModelOptions]="{ standalone: true }"
      (nzTreeCheckboxChange)="onCheckbox($event)"
      (nzTreeClick)="onTitleClick($event)"
      (nzRemoved)="cascade($event, false)"
      (nzCleared)="onCleared()"
    ></nz-tree-select>
  `,
  styles: `
    :host {
      display: block;
      min-width: 140px;
    }
    nz-tree-select {
      width: 100%;
    }
  `,
})
export class DeptTreeSelectComponent implements ControlValueAccessor {
  private readonly service = inject(DeptTreeSelectService);
  protected readonly i18n = inject(I18nService);

  readonly nodes = input<NzTreeNodeOptions[]>([]);
  readonly placeholder = input<string | null>(null);
  readonly size = input<'default' | 'small'>('default');
  readonly csv = input(false, { transform: booleanAttribute });
  /** false = giữ nguyên cây của trang (vd. cây theo phiên bản tổ chức RESUME_NO, khác cây hiện tại). */
  readonly orgTree = input(true, { transform: booleanAttribute });

  private readonly select = viewChild.required(NzTreeSelectComponent);
  private readonly org = signal<OrgTreeDept[]>([]);

  protected readonly checked = signal<string[]>([]);
  protected readonly disabled = signal(false);
  protected readonly tree = computed(() => mergeDeptTree(this.nodes(), this.orgTree() ? this.org() : []));
  /** Giống cây sơ đồ tổ chức: lúc mở chỉ bung cấp 1. */
  protected readonly rootKeys = computed(() => this.tree().nodes.map((n) => n.key));
  protected readonly dropdownStyle = { 'max-height': '420px', 'min-width': '320px', overflow: 'auto' };

  private onChange: (value: string[] | string | null) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  constructor() {
    effect(() => {
      const lang = this.i18n.lang();
      if (this.orgTree()) void this.service.getOrgTree(lang).then((list) => this.org.set(list));
    });
  }

  writeValue(value: string[] | string | null): void {
    const list = Array.isArray(value) ? value : (value ?? '').split(',').filter(Boolean);
    this.checked.set([...list]);
  }

  registerOnChange(fn: (value: string[] | string | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.disabled.set(disabled);
  }

  protected onCheckedChange(keys: string[] | null): void {
    // Giữ nguyên tham chiếu mảng để ngModel không ghi ngược lại làm thu gọn các nhánh đang mở.
    const list = keys ?? [];
    this.checked.set(list);
    const { allowed } = this.tree();
    const value = list.filter((k) => allowed.has(k));
    this.onChange(this.csv() ? value.join(',') || null : value);
    this.onTouched();
  }

  /*
   * nz-tree-select ở chế độ nzCheckStrictly không tự tick bộ phận con. Các handler dưới đây chạy TRƯỚC khi
   * nz-tree-select gom danh sách đã tick (đăng ký trong template, trước ngOnInit của nó) nên chỉ cần cập nhật
   * checkedNodeList của tree service là giá trị trả ra đã gồm cả bộ phận con.
   */

  protected onCheckbox(event: NzFormatEmitEvent): void {
    if (event.node) this.cascade(event.node, event.node.isChecked);
  }

  /** Bấm vào tên: nz-tree-select tự đảo isChecked ngay sau handler này nên phải trả lại trạng thái cũ cho node. */
  protected onTitleClick(event: NzFormatEmitEvent): void {
    const node = event.node;
    if (!node) return;
    const next = !node.isChecked;
    this.cascade(node, next);
    node.isChecked = !next;
  }

  protected onCleared(): void {
    this.select().selectedNodes.forEach((n) => this.cascade(n, false));
  }

  protected cascade(node: NzTreeNode, checked: boolean): void {
    node.isChecked = checked;
    this.select().nzTreeService.setCheckedNodeList(node);
    node.children.forEach((child) => this.cascade(child, checked));
  }
}
