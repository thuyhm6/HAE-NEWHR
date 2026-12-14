import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzFormatEmitEvent, NzTreeNodeOptions } from 'ng-zorro-antd/core/tree';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzRadioModule } from 'ng-zorro-antd/radio';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTabsModule } from 'ng-zorro-antd/tabs';
import { NzTreeModule } from 'ng-zorro-antd/tree';

import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../../core/config/table-pagination.config';
import { I18nService } from '../../../i18n/i18n.service';
import {
  ChangeDetailRow,
  DeptHistoryRow,
  OrgChangeProcessService,
  ResumeOption,
} from '../org-change-process.service';
import { exportRowsToXlsx } from '../org-table-export.util';
import { collectAllTreeKeys } from '../org-tree.util';

/** Màn hình bên phải - đúng tham số targetRel của bản cũ. */
type TargetRel = 'viewChangeInfoList' | 'viewOrgChangePanel';

/**
 * Cây tổ chức dùng chung (/org/orgManage/viewCommonOrgTreeInfo?targetRel=...) - port viewCommonOrgTreeInfo.jsp
 * dự án cũ: bên trái chọn phiên bản + cây phòng ban của phiên bản (tìm theo tên, mở/đóng tất cả), bên phải
 * nạp theo targetRel:
 *  - viewChangeInfoList (Kiểm tra thay đổi): 2 tab Thông tin tổ chức / Thông tin cá nhân
 *    (viewChangeInfoList.jsp + viewChangeDetailInfoList.jsp).
 *  - viewOrgChangePanel (Lý lịch tổ chức): 2 tab Phòng ban / Trưởng phòng (viewOrgChangePanel.jsp +
 *    viewOrgChangeList.jsp).
 * Bấm 1 phòng ban trên cây thì tải lại bên phải theo phòng ban đó (ban đầu DEPTNO rỗng như bản cũ).
 */
@Component({
  selector: 'app-org-common-tree-info',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NzButtonModule,
    NzIconModule,
    NzInputModule,
    NzRadioModule,
    NzSelectModule,
    NzTableModule,
    NzTabsModule,
    NzTreeModule,
  ],
  templateUrl: './org-common-tree-info.component.html',
  styleUrl: './org-common-tree-info.component.scss',
})
export class OrgCommonTreeInfoComponent implements OnInit {
  private readonly service = inject(OrgChangeProcessService);
  private readonly route = inject(ActivatedRoute);
  private readonly message = inject(NzMessageService);
  protected readonly i18n = inject(I18nService);

  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;

  protected targetRel: TargetRel = 'viewChangeInfoList';

  protected readonly resumes = signal<ResumeOption[]>([]);
  protected readonly resumeNo = signal<string | null>(null);
  protected readonly treeNodes = signal<NzTreeNodeOptions[]>([]);
  protected readonly expandedKeys = signal<string[]>([]);
  protected readonly loadingTree = signal(false);
  protected treeSearchInput = '';
  protected readonly treeSearchValue = signal('');
  protected expandMode: 'open' | 'close' | null = null;

  protected readonly deptNo = signal<string | null>(null);
  protected readonly deptLabel = signal<string>('');
  protected readonly tabIndex = signal(0);

  protected readonly orgRows = signal<ChangeDetailRow[]>([]);
  protected readonly empRows = signal<ChangeDetailRow[]>([]);
  protected readonly historyRows = signal<DeptHistoryRow[]>([]);
  protected readonly managerRows = signal<DeptHistoryRow[]>([]);
  protected readonly loadingRight = signal(false);
  /** Ô lọc nhanh trên bảng (bản cũ bật bFilter của DataTables ở trang Kiểm tra thay đổi). */
  protected quickFilter = '';
  protected readonly quickFilterValue = signal('');

  protected readonly filteredOrgRows = computed(() => this.applyQuickFilter(this.orgRows()));
  protected readonly filteredEmpRows = computed(() => this.applyQuickFilter(this.empRows()));

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    const params = this.route.snapshot.queryParamMap;
    this.targetRel = params.get('targetRel') === 'viewOrgChangePanel' ? 'viewOrgChangePanel' : 'viewChangeInfoList';
    const queryResume = params.get('RESUME_NO');
    try {
      const resumes = (await this.service.getResumes()) ?? [];
      this.resumes.set(resumes);
      this.resumeNo.set(resumes.find((r) => r.no === queryResume)?.no ?? resumes[0]?.no ?? null);
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    }
    await this.loadTree();
    await this.loadRight();
  }

  protected get isChangeCheck(): boolean {
    return this.targetRel === 'viewChangeInfoList';
  }

  protected resumeLabel(r: ResumeOption): string {
    return this.service.resumeLabel(r);
  }

  /** Bản cũ: đổi phiên bản thì submit lại cả trang (cây + bên phải với DEPTNO rỗng). */
  protected async onResumeChange(no: string | null): Promise<void> {
    this.resumeNo.set(no);
    this.deptNo.set(null);
    this.deptLabel.set('');
    await this.loadTree();
    await this.loadRight();
  }

  private async loadTree(): Promise<void> {
    this.loadingTree.set(true);
    try {
      const nodes = this.service.buildDeptTree(await this.service.getResumeDepts(this.resumeNo()));
      this.treeNodes.set(nodes);
      // Mặc định mở cấp gốc để thấy ngay các phòng ban cấp 1.
      this.expandedKeys.set(nodes.map((n) => n.key as string));
      this.expandMode = null;
    } catch {
      this.treeNodes.set([]);
    } finally {
      this.loadingTree.set(false);
    }
  }

  protected onExpandModeChange(mode: 'open' | 'close'): void {
    this.expandMode = mode;
    this.expandedKeys.set(mode === 'open' ? collectAllTreeKeys(this.treeNodes()) : []);
  }

  /** Bản cũ: tìm gần đúng theo tên phòng ban rồi mở các node cha của kết quả. */
  protected searchTree(): void {
    const kw = this.treeSearchInput.trim();
    if (!kw) {
      this.message.info(this.i18n.t('org.title.INPUT_SELECTINFO', 'Xin nhập thông tin tìm kiếm'));
      return;
    }
    this.treeSearchValue.set(kw);
  }

  protected async onNodeClick(event: NzFormatEmitEvent): Promise<void> {
    const node = event.node;
    if (!node) return;
    this.deptNo.set(node.key);
    this.deptLabel.set(`${node.key} - ${node.title}`);
    await this.loadRight();
  }

  protected async clearDept(): Promise<void> {
    this.deptNo.set(null);
    this.deptLabel.set('');
    await this.loadRight();
  }

  protected async onTabChange(index: number): Promise<void> {
    this.tabIndex.set(index);
    await this.loadRight();
  }

  protected onQuickFilter(value: string): void {
    this.quickFilter = value;
    this.quickFilterValue.set(value.trim().toUpperCase());
  }

  private applyQuickFilter(rows: ChangeDetailRow[]): ChangeDetailRow[] {
    const kw = this.quickFilterValue();
    if (!kw) return rows;
    return rows.filter((r) =>
      Object.values(r).some((v) => v !== null && v !== undefined && String(v).toUpperCase().includes(kw)),
    );
  }

  /** Nạp tab đang mở - đúng bản cũ mỗi tab là 1 request AJAX riêng (j-ajax). */
  private async loadRight(): Promise<void> {
    const resumeNo = this.resumeNo();
    if (!resumeNo) {
      this.orgRows.set([]);
      this.empRows.set([]);
      this.historyRows.set([]);
      this.managerRows.set([]);
      return;
    }
    const deptNo = this.deptNo();
    this.loadingRight.set(true);
    try {
      if (this.isChangeCheck) {
        if (this.tabIndex() === 1) this.empRows.set((await this.service.getChangeDetailEmp(resumeNo, deptNo)) ?? []);
        else this.orgRows.set((await this.service.getChangeDetailOrg(resumeNo, deptNo)) ?? []);
      } else if (this.tabIndex() === 1) {
        this.managerRows.set((await this.service.getDeptManagerHistory(resumeNo, deptNo)) ?? []);
      } else {
        this.historyRows.set((await this.service.getDeptHistory(resumeNo, deptNo)) ?? []);
      }
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.loadingRight.set(false);
    }
  }

  protected exportHistory(): void {
    const t = (k: string, f: string) => this.i18n.t(k, f);
    exportRowsToXlsx(
      'ly_lich_phong_ban.xlsx',
      'LyLichPhongBan',
      [
        [
          'No.',
          t('org.title.DATE', 'Thời gian'),
          t('org.title.EXPERIENCE_TYPE', 'Phân loại'),
          t('org.title.DEPT_ID', 'ID phòng ban'),
          t('org.title.dept', 'Phòng ban'),
          t('org.title.MINISTER', 'Trưởng phòng'),
        ],
      ],
      this.historyRows().map((r, i) => [i + 1, r.changeDate, r.experienceTypeName, r.deptNo, r.deptName, r.localName]),
    );
  }

  protected exportManager(): void {
    const t = (k: string, f: string) => this.i18n.t(k, f);
    exportRowsToXlsx(
      'ly_lich_truong_phong.xlsx',
      'LyLichTruongPhong',
      [
        [
          'No.',
          t('org.title.STARTDATE', 'Ngày bắt đầu'),
          t('org.title.DEPT_ID', 'ID phòng ban'),
          t('org.title.dept', 'Phòng ban'),
          t('org.title.MINISTER', 'Trưởng phòng'),
          t('org.title.EMPID', 'Mã nhân viên'),
          t('org.title.OFFICE_NAME', 'Trạng thái'),
        ],
      ],
      this.managerRows().map((r, i) => [i + 1, r.changeDate, r.deptNo, r.deptName, r.localName, r.empId, r.empOfficeName]),
    );
  }
}
