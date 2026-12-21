import { CommonModule } from '@angular/common';
import { Component, ElementRef, NgZone, OnDestroy, OnInit, ViewChild, ViewEncapsulation, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzTreeNodeOptions } from 'ng-zorro-antd/core/tree';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { select } from 'd3-selection';
import { ZoomBehavior, zoom, zoomIdentity } from 'd3-zoom';
import 'd3-transition';

import { I18nService } from '../../../i18n/i18n.service';
import { OrgChartCardComponent } from './org-chart-card.component';
import { OrgLayoutLink, OrgLayoutNode, computeOrgChartLayout } from './org-chart-layout';
import { OrgChangeProcessService } from '../org-change-process.service';
import { OrgCurrentDeptDetailComponent } from '../org-current-info/org-current-dept-detail.component';
import { OrgInfoService, OrgNodeRow } from './org-info.service';
import { DeptTreeSelectComponent } from '../../../shared/dept-tree-select/dept-tree-select.component';

const SCALE_EXTENT: [number, number] = [0.2, 2.5];

/** Duyệt đệ quy toàn bộ cây, gom id của các node thỏa predicate (và có con) vào `out` - dùng để tính
 *  trạng thái thu gọn mặc định lúc tải xong / khi bấm "Thu gọn". */
function collectCollapsibleIds(nodes: OrgNodeRow[], predicate: (n: OrgNodeRow) => boolean, out: Set<string>): void {
  nodes.forEach((n) => {
    if (n.children?.length) {
      if (predicate(n)) out.add(n.id);
      collectCollapsibleIds(n.children, predicate, out);
    }
  });
}

/**
 * Sơ đồ tổ chức dạng biểu đồ trực quan (viewOrgInfo), zoomable/pannable bằng D3 - port từ
 * HVV-VHR/frontend-ng/src/app/view-org-info (xem ghi chú chi tiết trong org-chart-layout.ts và
 * org-chart-card.component.ts). Dữ liệu: OrgChangeProcessController#getOrgChart (port select "getDeptInfo" của
 * viewOrgInfo.jsp dự án cũ - chỉ phòng ban, "Tên(số NV)", trưởng phòng/chức vụ/ảnh). Có bộ lọc Phòng ban
 * (START WITH), checkbox Trưởng phòng / Hình ảnh, In, bấm tên trưởng phòng mở popup thông tin phòng ban.
 *
 * Khác bản CSS thuần trước đây (nested <ul>/<li> đệ quy qua OrgNodeComponent + OrgChartStateService, chỉ
 * cuộn ngang): tọa độ từng node được tính sẵn bằng d3-hierarchy/d3-tree (org-chart-layout.ts), render
 * phẳng bằng *ngFor qua OrgChartCardComponent định vị tuyệt đối, đường nối vẽ bằng <svg><path> (elbow),
 * và có pan/zoom qua d3-zoom. CSS .tf-nc/.dept-node/.manager-info/... giữ nguyên, chỉ bỏ phần vẽ đường
 * nối bằng ::before/::after. ViewEncapsulation.None vì OrgChartCardComponent là component con dùng
 * chung các class này.
 *
 * d3-zoom được gắn trong NgZone.runOutsideAngular vì app dùng zone.js - nếu không, mỗi tick wheel/drag/
 * transition sẽ kích hoạt 1 vòng change detection của toàn bộ cây, rất tốn. Transform (translate/scale)
 * được set thẳng vào style của #world bằng DOM API trong callback 'zoom', không qua signal - chỉ có
 * layout (nodes/links, đổi khi treeData/collapsedIds đổi) mới đi qua Angular template.
 */
@Component({
  selector: 'app-org-info',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NzButtonModule,
    NzCardModule,
    NzCheckboxModule,
    NzIconModule,
    NzModalModule,
    DeptTreeSelectComponent,
    OrgChartCardComponent,
    OrgCurrentDeptDetailComponent,
  ],
  templateUrl: './org-info.component.html',
  styleUrl: './org-info.component.scss',
  encapsulation: ViewEncapsulation.None,
})
export class OrgInfoComponent implements OnInit, OnDestroy {
  protected readonly roots = signal<OrgNodeRow[]>([]);
  protected readonly loading = signal(false);
  protected readonly loadError = signal(false);
  protected readonly collapsedIds = signal<Set<string>>(new Set());

  /** Bộ lọc bản cũ: Phòng ban (START WITH), checkbox Trưởng phòng / Hình ảnh (changeLayout()). */
  protected readonly deptNodes = signal<NzTreeNodeOptions[]>([]);
  protected deptNo: string | null = null;
  protected readonly showManager = signal(true);
  protected readonly showPhoto = signal(true);
  /** Popup thông tin phòng ban khi bấm tên trưởng phòng (bản cũ openEmpInfoWin -> viewCurrentOrgDetailInfo). */
  protected readonly detailDeptNo = signal<string | null>(null);

  protected readonly layout = computed(() => computeOrgChartLayout(this.roots(), this.collapsedIds()));

  protected readonly openDeptDetail = (deptNo: string): void => {
    this.zone.run(() => this.detailDeptNo.set(deptNo));
  };

  /** Truyền thẳng làm callback xuống OrgChartCardComponent (mọi card dùng chung 1 hàm) thay vì
   *  bắn Output bong bóng lên qua từng cấp. */
  protected readonly toggleNode = (id: string): void => {
    const next = new Set(this.collapsedIds());
    if (next.has(id)) next.delete(id);
    else next.add(id);
    this.collapsedIds.set(next);
  };

  private viewportEl?: HTMLDivElement;
  private worldEl?: HTMLDivElement;
  private zoomBehavior?: ZoomBehavior<HTMLDivElement, unknown>;

  @ViewChild('viewport') set viewportRef(ref: ElementRef<HTMLDivElement> | undefined) {
    this.viewportEl = ref?.nativeElement;
    // Viewport bị *ngIf hủy (đang tải lại) -> gắn lại d3-zoom cho element mới.
    if (!ref) this.zoomBehavior = undefined;
    this.trySetupZoom();
  }

  @ViewChild('world') set worldRef(ref: ElementRef<HTMLDivElement> | undefined) {
    this.worldEl = ref?.nativeElement;
    this.trySetupZoom();
  }

  constructor(
    private readonly service: OrgInfoService,
    private readonly changeService: OrgChangeProcessService,
    private readonly zone: NgZone,
    protected readonly i18n: I18nService,
  ) {}

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    try {
      this.deptNodes.set(this.changeService.buildDeptTree((await this.changeService.getCurrentOrgTree()) ?? []));
    } catch {
      this.deptNodes.set([]);
    }
    await this.loadTree();
  }

  ngOnDestroy(): void {
    if (this.viewportEl) select(this.viewportEl).on('.zoom', null);
  }

  protected async loadTree(): Promise<void> {
    this.loading.set(true);
    this.loadError.set(false);
    try {
      const data = await this.service.getChartTree(this.deptNo);
      const list = data ?? [];
      this.roots.set(list);
      const initial = new Set<string>();
      collectCollapsibleIds(list, (n) => n.level >= 2, initial);
      this.collapsedIds.set(initial);
    } catch {
      this.roots.set([]);
      this.loadError.set(true);
    } finally {
      this.loading.set(false);
    }
  }

  /** In sơ đồ: mở cửa sổ tạm kèm toàn bộ stylesheet của trang (card dùng ViewEncapsulation.None). */
  protected printChart(): void {
    if (!this.worldEl) return;
    const win = window.open('', '_blank', 'width=1200,height=850');
    if (!win) return;
    const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
      .map((el) => el.outerHTML)
      .join('');
    const clone = this.worldEl.cloneNode(true) as HTMLElement;
    clone.style.transform = 'none';
    win.document.write(
      `<!DOCTYPE html><html><head><meta charset="utf-8"><base href="${document.baseURI}">${styles}</head>` +
        `<body style="margin:12px">${clone.outerHTML}</body></html>`,
    );
    win.document.close();
    win.focus();
    setTimeout(() => {
      win.print();
      win.close();
    }, 500);
  }

  protected expandAll(): void {
    this.collapsedIds.set(new Set());
  }

  protected collapseAll(): void {
    const next = new Set<string>();
    collectCollapsibleIds(this.roots(), (n) => n.level >= 1, next);
    this.collapsedIds.set(next);
  }

  protected trackNode(_index: number, n: OrgLayoutNode): string {
    return n.data.id;
  }

  protected trackLink(_index: number, l: OrgLayoutLink): string {
    return l.id;
  }

  protected zoomIn(): void {
    if (!this.viewportEl || !this.zoomBehavior) return;
    this.zone.runOutsideAngular(() => {
      select(this.viewportEl!).transition().duration(300).call(this.zoomBehavior!.scaleBy, 1.2);
    });
  }

  protected zoomOut(): void {
    if (!this.viewportEl || !this.zoomBehavior) return;
    this.zone.runOutsideAngular(() => {
      select(this.viewportEl!).transition().duration(300).call(this.zoomBehavior!.scaleBy, 1 / 1.2);
    });
  }

  protected resetZoom(): void {
    this.zone.runOutsideAngular(() => this.fitToViewport(true));
  }

  /** Gắn d3-zoom vào #viewport khi cả 2 element (viewport + world) đã tồn tại trong DOM - chỉ xảy ra
   *  đúng 1 lần cho mỗi lần *ngIf chuyển từ ẩn sang hiện (load xong lần đầu, hoặc bấm "Thử lại" sau
   *  lỗi), KHÔNG chạy lại mỗi khi roots/collapsedIds đổi trong lúc chart đã hiển thị - nếu không mỗi
   *  lần expand/collapse 1 node sẽ tự nhảy về fit view, phá pan/zoom hiện tại của user. */
  private trySetupZoom(): void {
    if (!this.viewportEl || !this.worldEl || this.zoomBehavior) return;
    const worldEl = this.worldEl;
    this.zone.runOutsideAngular(() => {
      this.zoomBehavior = zoom<HTMLDivElement, unknown>()
        .scaleExtent(SCALE_EXTENT)
        .clickDistance(10)
        .on('zoom', (event) => {
          worldEl.style.transform = `translate(${event.transform.x}px, ${event.transform.y}px) scale(${event.transform.k})`;
        });
      select(this.viewportEl!).call(this.zoomBehavior).on('dblclick.zoom', null);
      this.fitToViewport(false);
    });
  }

  private fitToViewport(animate: boolean): void {
    if (!this.viewportEl || !this.zoomBehavior) return;
    const { width, height } = this.layout();
    if (width === 0 || height === 0) return;

    const vpWidth = this.viewportEl.clientWidth;
    const vpHeight = this.viewportEl.clientHeight;
    const rawScale = Math.min(vpWidth / width, vpHeight / height);
    const scale = Math.max(SCALE_EXTENT[0], Math.min(SCALE_EXTENT[1], rawScale));
    const tx = (vpWidth - width * scale) / 2;
    const ty = (vpHeight - height * scale) / 2;
    const transform = zoomIdentity.translate(tx, ty).scale(scale);

    const selection = select(this.viewportEl);
    if (animate) selection.transition().duration(300).call(this.zoomBehavior.transform, transform);
    else selection.call(this.zoomBehavior.transform, transform);
  }
}
