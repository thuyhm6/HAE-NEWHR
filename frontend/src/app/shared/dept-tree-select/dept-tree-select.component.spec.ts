import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { NzTreeNodeOptions } from 'ng-zorro-antd/core/tree';

import { DeptTreeSelectComponent } from './dept-tree-select.component';

@Component({
  imports: [FormsModule, DeptTreeSelectComponent],
  template: `
    <app-dept-tree-select [nodes]="nodes" [ngModel]="list()" (ngModelChange)="list.set($event)" />
    <app-dept-tree-select csv [nodes]="nodes" [ngModel]="text()" (ngModelChange)="text.set($event)" />
  `,
})
class HostComponent {
  // Người dùng chỉ có quyền B, B1, B2 (cha A không được phân quyền) và C.
  nodes: NzTreeNodeOptions[] = [
    { key: 'C', title: 'c', isLeaf: true },
    { key: 'B', title: 'b', children: [{ key: 'B1', title: 'b1' }, { key: 'B2', title: 'b2' }] },
  ];
  list = signal<string[]>([]);
  text = signal<string | null>(null);
}

const ORG = [
  { code: 'A', name: 'Team A', parentCode: '0' },
  { code: 'X', name: 'Khác', parentCode: 'A' },
  { code: 'B', name: 'Part B', parentCode: 'A' },
  { code: 'B2', name: 'Cell B2', parentCode: 'B' },
  { code: 'B1', name: 'Cell B1', parentCode: 'B' },
  { code: 'C', name: 'Part C', parentCode: 'A' },
];

describe('DeptTreeSelectComponent', () => {
  let fixture: ComponentFixture<HostComponent>;

  const settle = async (): Promise<void> => {
    for (let i = 0; i < 4; i++) {
      fixture.detectChanges();
      await new Promise((r) => setTimeout(r, 20));
    }
  };
  const treeNodes = (): HTMLElement[] => Array.from(document.querySelectorAll<HTMLElement>('nz-tree-node[builtin]'));
  const titles = (): string[] => treeNodes().map((n) => n.querySelector('nz-tree-node-title')?.textContent?.trim() ?? '');
  const node = (title: string): HTMLElement => treeNodes()[titles().indexOf(title)];
  const isChecked = (title: string): boolean => !!node(title).querySelector('.ant-select-tree-checkbox-checked');
  const click = async (el: Element | null): Promise<void> => {
    (el as HTMLElement).click();
    await settle();
  };
  const tick = (title: string): Promise<void> => click(node(title).querySelector('.ant-select-tree-checkbox'));
  const expand = (title: string): Promise<void> => click(node(title).querySelector('.ant-select-tree-switcher'));
  const open = (index: number): Promise<void> => click(fixture.nativeElement.querySelectorAll('nz-tree-select')[index]);

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [HostComponent], providers: [provideHttpClient(), provideHttpClientTesting()] });
    fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    TestBed.inject(HttpTestingController).expectOne((r) => r.url.endsWith('/currentOrg/tree')).flush(ORG);
    await settle();
  });

  afterEach(() => fixture.destroy());

  it('hiển thị phân cấp và thứ tự theo cây tổ chức, ẩn phòng ban không có quyền', async () => {
    await open(0);
    expect(titles()).toEqual(['Team A', 'Part B', 'Part C']);
    // Bộ phận cha có mũi tên để sổ ra bộ phận con, bộ phận không có con thì không.
    expect(node('Part B').querySelector('.ant-select-tree-switcher svg[data-icon="caret-down"]')).not.toBeNull();
    expect(node('Part C').querySelector('.ant-select-tree-switcher svg')).toBeNull();
    await expand('Part B');
    expect(titles()).toEqual(['Team A', 'Part B', 'Cell B2', 'Cell B1', 'Part C']);
  });

  it('tick cha thì tick con, nhánh đang mở không bị thu gọn, bỏ tick riêng từng con được', async () => {
    await open(0);
    await expand('Part B');
    await tick('Part B');
    expect([...fixture.componentInstance.list()].sort()).toEqual(['B', 'B1', 'B2']);
    expect(titles()).toContain('Cell B1');
    expect(isChecked('Cell B1')).toBe(true);

    await tick('Cell B1');
    expect([...fixture.componentInstance.list()].sort()).toEqual(['B', 'B2']);
    expect(isChecked('Part B')).toBe(true);
    expect(isChecked('Cell B1')).toBe(false);

    await tick('Part B');
    expect(fixture.componentInstance.list()).toEqual([]);
    expect(isChecked('Cell B2')).toBe(false);
  });

  it('bấm vào tên cũng tick được; cha không có quyền không nằm trong giá trị', async () => {
    await open(0);
    await click(node('Team A').querySelector('.ant-select-tree-node-content-wrapper'));
    expect([...fixture.componentInstance.list()].sort()).toEqual(['B', 'B1', 'B2', 'C']);
    expect(isChecked('Team A')).toBe(true);
    await click(node('Team A').querySelector('.ant-select-tree-node-content-wrapper'));
    expect(fixture.componentInstance.list()).toEqual([]);
  });

  it('csv: trả chuỗi, xóa chọn về null, trang xóa lọc thì bỏ hết tick', async () => {
    await open(1);
    await tick('Part B');
    expect(fixture.componentInstance.text()!.split(',').sort()).toEqual(['B', 'B1', 'B2']);
    await click(fixture.nativeElement.querySelectorAll('nz-tree-select')[1].querySelector('.ant-select-clear'));
    expect(fixture.componentInstance.text()).toBeNull();

    if (!treeNodes().length) await open(1);
    await tick('Part C');
    expect(fixture.componentInstance.text()).toBe('C');
    fixture.componentInstance.text.set(null);
    await settle();
    if (!treeNodes().length) await open(1);
    await tick('Part B');
    expect(fixture.componentInstance.text()!.split(',').sort()).toEqual(['B', 'B1', 'B2']);
  });

  it('bấm x trên thẻ bộ phận cha thì bỏ luôn bộ phận con', async () => {
    fixture.componentInstance.list.set(['B', 'B1', 'B2', 'C']);
    await settle();
    await click(fixture.nativeElement.querySelector('nz-tree-select .ant-select-selection-item-remove'));
    expect(fixture.componentInstance.list()).toEqual(['C']);
  });
});
