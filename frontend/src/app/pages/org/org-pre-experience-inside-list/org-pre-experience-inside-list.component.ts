import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';

import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../../core/config/table-pagination.config';
import { I18nService } from '../../../i18n/i18n.service';
import { TabService } from '../../../shell/tab.service';
import {
  CodeOption,
  OrgChangeProcessService,
  PreExperienceRow,
  RESUME_CONFIRMED,
  ResumeOption,
} from '../org-change-process.service';
import { QuickFilterComponent } from '../../../shared/quick-filter/quick-filter.component';
import { quickFilterRows } from '../../../shared/ess-list-utils';

/**
 * Kiểm tra quyết định dự kiến (/org/orgManage/viewOrgPreExperirnceInsideList) - port
 * viewOrgPreExperirnceInsideList.jsp dự án cũ: liệt kê các quyết định (HR_EXPERIENCE_INSIDE) có hiệu lực sau
 * ngày thay đổi của phiên bản; người dùng chọn phòng ban "Hiện tại" (ô editable select của bản cũ -> nz-select
 * trong ô) cho các dòng đã tick rồi Lưu để chép sang quyết định của phiên bản. Dropdown phiên bản bị khóa
 * giống bản cũ (chỉ xem đúng phiên bản truyền từ trang trước / mặc định).
 */
@Component({
  selector: 'app-org-pre-experience-inside-list',
  standalone: true,
  imports: [
    NzModalModule,QuickFilterComponent, CommonModule, FormsModule, NzButtonModule, NzIconModule, NzSelectModule, NzTableModule],
  templateUrl: './org-pre-experience-inside-list.component.html',
  styleUrl: './org-pre-experience-inside-list.component.scss',
})
export class OrgPreExperienceInsideListComponent implements OnInit {
  private readonly service = inject(OrgChangeProcessService);
  private readonly route = inject(ActivatedRoute);
  private readonly tabs = inject(TabService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  protected readonly i18n = inject(I18nService);

  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;

  protected readonly resumes = signal<ResumeOption[]>([]);
  protected readonly resumeNo = signal<string | null>(null);
  protected readonly depts = signal<CodeOption[]>([]);
  protected readonly rows = signal<PreExperienceRow[]>([]);

  /** Lọc nhanh trên dữ liệu đã tải. */
  protected readonly quickFilter = signal('');
  protected readonly filteredRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly checked = signal<Set<string>>(new Set());
  /** Phòng ban "Hiện tại" người dùng chọn theo SEQ. */
  protected readonly nowDept: Record<string, string | null> = {};

  protected readonly confirmed = computed(
    () => this.resumes().find((r) => r.no === this.resumeNo())?.activity === RESUME_CONFIRMED,
  );
  protected readonly allChecked = computed(
    () => this.filteredRows().length > 0 && this.filteredRows().every((r) => this.checked().has(r.seq)),
  );
  protected readonly someChecked = computed(() => this.checked().size > 0 && !this.allChecked());

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    const queryResume = this.route.snapshot.queryParamMap.get('RESUME_NO');
    try {
      const [resumes, depts] = await Promise.all([this.service.getResumes(), this.service.getDepts()]);
      this.resumes.set(resumes ?? []);
      this.depts.set(depts ?? []);
      this.resumeNo.set(resumes?.find((r) => r.no === queryResume)?.no ?? resumes?.[0]?.no ?? null);
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    }
    await this.search();
  }

  protected resumeLabel(r: ResumeOption): string {
    return this.service.resumeLabel(r);
  }

  protected async search(): Promise<void> {
    this.loading.set(true);
    try {
      this.rows.set((await this.service.getPreExperienceList(this.resumeNo())) ?? []);
      this.checked.set(new Set());
      Object.keys(this.nowDept).forEach((k) => delete this.nowDept[k]);
    } catch {
      this.rows.set([]);
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.loading.set(false);
    }
  }

  protected isChecked(seq: string): boolean {
    return this.checked().has(seq);
  }

  protected toggleRow(seq: string, value: boolean): void {
    const next = new Set(this.checked());
    if (value) next.add(seq);
    else next.delete(seq);
    this.checked.set(next);
  }

  protected toggleAll(value: boolean): void {
    this.checked.set(value ? new Set(this.filteredRows().map((r) => r.seq)) : new Set());
  }

  /** Chọn phòng ban "Hiện tại" thì tự tick dòng đó cho tiện (bản cũ phải tick tay). */
  protected onNowDeptChange(seq: string, deptNo: string | null): void {
    this.nowDept[seq] = deptNo;
    if (deptNo && !this.isChecked(seq)) this.toggleRow(seq, true);
  }

  protected save(): void {
    const resumeNo = this.resumeNo();
    const items = this.rows()
      .filter((r) => this.checked().has(r.seq))
      .map((r) => ({ seq: r.seq, deptNo: this.nowDept[r.seq] ?? null }));
    if (!resumeNo || !items.length) {
      this.message.info(this.i18n.t('org.title.NOTSAVE_DATA', 'Không có dữ liệu cần lưu'));
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('org.title.SAVE_CONFIRM', 'Đồng ý lưu không?'),
      nzOnOk: async () => {
        this.saving.set(true);
        try {
          const res = await this.service.savePreExperiences(resumeNo, items);
          if (res.success) {
            this.message.success(this.i18n.t(res.messageKey || '', 'Thành công'));
            await this.search();
          } else {
            this.message.error(res.message || this.i18n.t(res.messageKey || '', 'Thất bại'));
          }
        } catch {
          this.message.error(this.i18n.t('liang.alert.message.ess.trans.operation_failure', 'Thất bại'));
        } finally {
          this.saving.set(false);
        }
      },
    });
  }

  /** Bản cũ: "Tiếp theo" quay về Quy trình thay đổi của phiên bản hiện tại. */
  protected nextStage(): void {
    const no = this.resumeNo();
    const path = '/org/orgManage/viewResumeProcess' + (no ? `?RESUME_NO=${encodeURIComponent(no)}` : '');
    this.tabs.openTab(path, this.i18n.t('org.title.ADAPTATION_PROCESS', 'Quy trình thay đổi'), 'route');
  }
}
