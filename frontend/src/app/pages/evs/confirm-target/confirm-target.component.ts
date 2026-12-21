import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';

import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../../core/config/table-pagination.config';
import { I18nService } from '../../../i18n/i18n.service';
import { EvsCodeOption, EvsCommonService, EvsResumeOption } from '../shared/evs-common.service';
import { EvsTargetInfoModalComponent } from '../shared/evs-target-info-modal/evs-target-info-modal.component';
import { ConfirmTargetRow, ConfirmTargetService } from './confirm-target.service';
import { QuickFilterComponent } from '../../../shared/quick-filter/quick-filter.component';
import { quickFilterRows } from '../../../shared/ess-list-utils';

export interface ConfirmTargetConfig {
  apiBase: 'confirmTarget1' | 'confirmTarget2';
  i18nPrefix: string;
  /** ACTIVITY truyền sang viewConfirmTargetInfo: 14015364 (cấp 1) / 14015365 (cấp 2). */
  confirmActivity: string;
  /** seach_LIMIT dùng lọc danh sách đợt đánh giá (PKG_EVS_PROCESS.GET_EVS_LIMIT). */
  evsLevel: string;
  /** Cấp xác nhận cố định (viewConfirmTarget2 = '2'); không có: query AFFIRM_LEVEL, mặc định '1'. */
  fixedAffirmLevel?: '1' | '2';
}

/** Trạng thái "chưa đăng ký mục tiêu": JSP cũ không cho mở popup (${item.ACTIVITY ne '14015354'}). */
const NOT_REGISTERED_ACTIVITY = '14015354';

/**
 * Xác nhận mục tiêu lần 1 / lần 2 - port evs/manage/viewConfirmTarget1.jsp, viewConfirmTarget2.jsp dự án cũ.
 * Bộ lọc: Tên đánh giá, Phòng ban (ait:evsCodeMulti EVS_DEPT1/2), Nhóm đánh giá (EVS_GROUP).
 * Bấm họ tên mở popup chi tiết mục tiêu để Xác nhận / Từ chối.
 */
@Component({
  selector: 'app-confirm-target',
  standalone: true,
  imports: [
    QuickFilterComponent,
    FormsModule,
    NzButtonModule,
    NzCheckboxModule,
    NzIconModule,
    NzSelectModule,
    NzTableModule,
    EvsTargetInfoModalComponent,
  ],
  templateUrl: './confirm-target.component.html',
  styleUrl: './confirm-target.component.scss',
})
export class ConfirmTargetComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;

  private readonly service = inject(ConfirmTargetService);
  private readonly common = inject(EvsCommonService);
  private readonly route = inject(ActivatedRoute);
  protected readonly i18n = inject(I18nService);

  protected config: ConfirmTargetConfig = { apiBase: 'confirmTarget1', i18nPrefix: 'evs.viewConfirmTarget1', confirmActivity: '', evsLevel: '' };
  private evsType = '';
  protected affirmLevel = '1';

  protected readonly loaded = signal(false);
  protected readonly resumeOptions = signal<EvsResumeOption[]>([]);
  protected readonly resumeSeq = signal<string | null>(null);
  protected readonly deptOptions = signal<EvsCodeOption[]>([]);
  protected readonly groupOptions = signal<EvsCodeOption[]>([]);
  protected readonly evsDepts = signal<string[]>([]);
  protected readonly evsGroups = signal<string[]>([]);

  protected readonly rows = signal<ConfirmTargetRow[]>([]);

  /** Lọc nhanh trên dữ liệu đã tải. */
  protected readonly quickFilter = signal('');
  protected readonly filteredRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));
  protected readonly loading = signal(false);
  protected readonly recordsTotal = signal(0);
  protected readonly recordsFiltered = signal(0);
  protected readonly pageIndex = signal(1);
  protected readonly pageSize = signal(TABLE_DEFAULT_PAGE_SIZE);
  protected readonly checked = signal<Set<string>>(new Set());

  // Popup chi tiết (viewConfirmTargetInfo)
  protected readonly detailVisible = signal(false);
  protected readonly detailSeq = signal<string | null>(null);
  protected readonly detailTitle = signal('');

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    this.config = this.route.snapshot.data['confirmTargetConfig'] as ConfirmTargetConfig;
    this.evsType = this.route.snapshot.queryParamMap.get('evsType') || 'performance';
    this.affirmLevel = this.config.fixedAffirmLevel ?? this.route.snapshot.queryParamMap.get('AFFIRM_LEVEL') ?? '1';
    try {
      const list = await this.common.getResumeOptions(this.evsType, this.config.evsLevel);
      this.resumeOptions.set(list);
      this.resumeSeq.set(list[0]?.seq ?? null);
    } catch {
      this.resumeOptions.set([]);
    }
    this.loaded.set(true);
    if (this.resumeSeq()) await this.onResumeChange(this.resumeSeq());
  }

  /** Đổi đợt đánh giá: nạp lại bộ lọc + tra cứu ngay (JSP cũ submit form khi change). */
  async onResumeChange(seq: string | null): Promise<void> {
    this.resumeSeq.set(seq);
    this.evsDepts.set([]);
    this.evsGroups.set([]);
    if (!seq) return;
    const [depts, groups] = await Promise.all([
      this.common.getAffirmDepts(seq, this.affirmLevel).catch(() => []),
      this.common.getParamCodes(seq, 'GROUP').catch(() => []),
    ]);
    this.deptOptions.set(depts);
    this.groupOptions.set(groups);
    await this.search();
  }

  async search(): Promise<void> {
    this.pageIndex.set(1);
    await this.load();
  }

  async load(): Promise<void> {
    const resumeSeq = this.resumeSeq();
    if (!resumeSeq) return;
    this.loading.set(true);
    try {
      const resp = await this.service.getObjectList(
        this.config.apiBase,
        {
          resumeSeq,
          evsType: this.evsType,
          affirmLevel: this.affirmLevel,
          evsDepts: this.evsDepts().join(','),
          evsGroups: this.evsGroups().join(','),
        },
        this.pageIndex(),
        (this.pageIndex() - 1) * this.pageSize(),
        this.pageSize(),
      );
      this.rows.set(resp.data ?? []);
      this.recordsTotal.set(resp.recordsTotal ?? 0);
      this.recordsFiltered.set(resp.recordsFiltered ?? 0);
      this.checked.set(new Set());
    } catch {
      this.rows.set([]);
      this.recordsTotal.set(0);
      this.recordsFiltered.set(0);
    } finally {
      this.loading.set(false);
    }
  }

  onPageIndexChange(index: number): void {
    this.pageIndex.set(index);
    this.load();
  }

  onPageSizeChange(size: number): void {
    this.pageSize.set(size);
    this.pageIndex.set(1);
    this.load();
  }

  protected t(key: string, fallback: string): string {
    return this.i18n.t(`${this.config.i18nPrefix}.${key}`, fallback);
  }

  isClickable(row: ConfirmTargetRow): boolean {
    return String(row.activity ?? '') !== NOT_REGISTERED_ACTIVITY;
  }

  openDetail(row: ConfirmTargetRow): void {
    if (!row.seq || !this.isClickable(row)) return;
    this.detailSeq.set(row.seq);
    this.detailTitle.set(row.localName ?? '');
    this.detailVisible.set(true);
  }

  // Checkbox chọn dòng (giữ như JSP cũ - checkboxCtrl group="viewConfirmTarget_checkbox")
  isChecked(seq?: string): boolean {
    return !!seq && this.checked().has(seq);
  }

  toggleRow(seq: string | undefined, value: boolean): void {
    if (!seq) return;
    const set = new Set(this.checked());
    if (value) set.add(seq);
    else set.delete(seq);
    this.checked.set(set);
  }

  allChecked(): boolean {
    return this.filteredRows().length > 0 && this.filteredRows().every((r) => this.isChecked(r.seq));
  }

  toggleAll(value: boolean): void {
    this.checked.set(value ? new Set(this.filteredRows().map((r) => r.seq!).filter(Boolean)) : new Set());
  }
}
