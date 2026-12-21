import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzTreeNodeOptions } from 'ng-zorro-antd/core/tree';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';

import { TABLE_PAGE_SIZE_OPTIONS } from '../../../core/config/table-pagination.config';
import { I18nService } from '../../../i18n/i18n.service';
import { buildSqlMasterExportUrl, quickFilterRows } from '../../../shared/ess-list-utils';
import { EvsCodeOption, EvsCommonService, EvsResumeOption } from '../shared/evs-common.service';
import { EvsTargetInfoModalComponent } from '../shared/evs-target-info-modal/evs-target-info-modal.component';
import { EvsTargetInfoFilter, EvsTargetInfoListService, EvsTargetInfoRow } from './evs-target-info-list.service';
import { EmpSearchInputComponent } from '../../../shared/emp-search-input/emp-search-input.component';
import { DeptTreeSelectComponent } from '../../../shared/dept-tree-select/dept-tree-select.component';
import { QuickFilterComponent } from '../../../shared/quick-filter/quick-filter.component';

/**
 * Tình trạng đăng ký mục tiêu - port evs/manage/viewEvsTargetInfoList.jsp dự án cũ
 * (EvsManageCtroller#viewEvsTargetInfoList, SQL "viewObjectListForItem").
 * Bộ lọc: Tên đánh giá, Mã NV/Họ tên, Phòng ban (+ gồm cấp dưới), Nhóm đánh giá. Bấm "Số chỉ tiêu" mở popup
 * chi tiết mục tiêu (viewConfirmTargetInfo, chỉ xem). Xuất Excel dùng SQL Master SQL_SEQMEAN=183 như bản cũ.
 */
@Component({
  selector: 'app-evs-target-info-list',
  standalone: true,
  imports: [
    QuickFilterComponent,
    EmpSearchInputComponent,
    FormsModule,
    NzButtonModule,
    NzIconModule,
    NzInputModule,
    NzSelectModule,
    NzTableModule,
    DeptTreeSelectComponent,
    EvsTargetInfoModalComponent,
  ],
  templateUrl: './evs-target-info-list.component.html',
  styleUrl: './evs-target-info-list.component.scss',
})
export class EvsTargetInfoListComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  /** Bản cũ: iDisplayLength = 100. */
  protected readonly defaultPageSize = 100;

  private readonly service = inject(EvsTargetInfoListService);
  private readonly common = inject(EvsCommonService);
  private readonly route = inject(ActivatedRoute);
  protected readonly i18n = inject(I18nService);

  private evsType = 'performance';

  protected readonly resumeOptions = signal<EvsResumeOption[]>([]);
  protected readonly resumeSeq = signal<string | null>(null);
  protected readonly keyword = signal('');
  protected readonly deptTree = signal<NzTreeNodeOptions[]>([]);
  protected readonly deptNo = signal<string | null>(null);
  protected readonly groupOptions = signal<EvsCodeOption[]>([]);
  protected readonly evsGroups = signal<string[]>([]);

  protected readonly rows = signal<EvsTargetInfoRow[]>([]);

  /** Lọc nhanh trên dữ liệu đã tải. */
  protected readonly quickFilter = signal('');
  protected readonly filteredRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));
  protected readonly loading = signal(false);

  protected readonly detailVisible = signal(false);
  protected readonly detailSeq = signal<string | null>(null);
  protected readonly detailTitle = signal('');

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    this.evsType = this.route.snapshot.queryParamMap.get('evsType') || 'performance';
    const [tree, resumes] = await Promise.all([
      this.common.getDeptTree().catch(() => []),
      this.common.getResumeOptions(this.evsType).catch(() => []),
    ]);
    this.deptTree.set(tree);
    this.resumeOptions.set(resumes);
    await this.onResumeChange(this.common.pickResumeSeq(resumes));
  }

  /** JSP cũ: đổi đợt đánh giá thì submit form ngay. */
  async onResumeChange(seq: string | null): Promise<void> {
    this.resumeSeq.set(seq);
    this.common.rememberResumeSeq(seq);
    this.evsGroups.set([]);
    this.groupOptions.set(seq ? await this.common.getParamCodes(seq, 'GROUP').catch(() => []) : []);
    await this.search();
  }

  private buildFilter(): EvsTargetInfoFilter {
    return {
      resumeSeq: this.resumeSeq() ?? '',
      keyword: this.keyword().trim(),
      searchDeptNo: this.deptNo() ?? '',
      evsGroups: this.evsGroups().join(','),
    };
  }

  async search(): Promise<void> {
    if (!this.resumeSeq()) {
      this.rows.set([]);
      return;
    }
    this.loading.set(true);
    try {
      this.rows.set(await this.service.getList(this.buildFilter()));
    } catch {
      this.rows.set([]);
    } finally {
      this.loading.set(false);
    }
  }

  /** Tham số = tên field form bỏ "seach_" như exportLOtImportExcel bản cũ (EVS_GROUP dạng 'a','b'). */
  exportUrl(): string {
    const f = this.buildFilter();
    return buildSqlMasterExportUrl('183', {
      RESUME_SEQ: f.resumeSeq,
      evsType: this.evsType,
      KEY: f.keyword,
      DEPTNO: f.searchDeptNo,
      EVS_GROUP: this.evsGroups().map((g) => `'${g}'`).join(','),
    });
  }

  openDetail(row: EvsTargetInfoRow): void {
    if (!row.seq) return;
    this.detailSeq.set(row.seq);
    this.detailTitle.set(row.evsItemCnt ?? '');
    this.detailVisible.set(true);
  }
}
