import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';

import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../../core/config/table-pagination.config';
import { I18nService } from '../../../i18n/i18n.service';
import { TabService } from '../../../shell/tab.service';
import { ExperienceRow, OrgChangeProcessService, ResumeOption } from '../org-change-process.service';
import { exportRowsToXlsx } from '../org-table-export.util';
import { QuickFilterComponent } from '../../../shared/quick-filter/quick-filter.component';
import { quickFilterRows } from '../../../shared/ess-list-utils';

/**
 * Lịch sử thay đổi - cá nhân (/org/orgManage/viewEmpChangeInfoList) - port viewEmpChangeInfoList.jsp dự án
 * cũ: chỉ xem danh sách quyết định của phiên bản, so sánh phòng ban / mã chi phí Trước - Hiện tại.
 */
@Component({
  selector: 'app-org-emp-change-info-list',
  standalone: true,
  imports: [QuickFilterComponent, CommonModule, FormsModule, NzButtonModule, NzIconModule, NzSelectModule, NzTableModule],
  templateUrl: './org-emp-change-info-list.component.html',
  styleUrl: './org-emp-change-info-list.component.scss',
})
export class OrgEmpChangeInfoListComponent implements OnInit {
  private readonly service = inject(OrgChangeProcessService);
  private readonly route = inject(ActivatedRoute);
  private readonly tabs = inject(TabService);
  private readonly message = inject(NzMessageService);
  protected readonly i18n = inject(I18nService);

  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;

  protected readonly resumes = signal<ResumeOption[]>([]);
  protected readonly resumeNo = signal<string | null>(null);
  protected readonly rows = signal<ExperienceRow[]>([]);

  /** Lọc nhanh trên dữ liệu đã tải. */
  protected readonly quickFilter = signal('');
  protected readonly filteredRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));
  protected readonly loading = signal(false);

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    const queryResume = this.route.snapshot.queryParamMap.get('RESUME_NO');
    try {
      const resumes = (await this.service.getResumes()) ?? [];
      this.resumes.set(resumes);
      this.resumeNo.set(resumes.find((r) => r.no === queryResume)?.no ?? resumes[0]?.no ?? null);
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    }
    await this.search();
  }

  protected resumeLabel(r: ResumeOption): string {
    return this.service.resumeLabel(r);
  }

  protected async onResumeChange(no: string | null): Promise<void> {
    this.resumeNo.set(no);
    await this.search();
  }

  protected async search(): Promise<void> {
    this.loading.set(true);
    try {
      this.rows.set((await this.service.getEmpChangeList(this.resumeNo())) ?? []);
    } catch {
      this.rows.set([]);
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.loading.set(false);
    }
  }

  protected exportExcel(): void {
    const t = (k: string, f: string) => this.i18n.t(k, f);
    const before = t('org.title.before', 'Trước');
    const now = t('org.title.NOW', 'Hiện tại');
    exportRowsToXlsx(
      'lich_su_thay_doi_ca_nhan.xlsx',
      'LichSuThayDoiCaNhan',
      [
        [
          'No.',
          t('org.title.LOCAL_NAME', 'Họ tên'),
          t('org.title.EMPID', 'Mã nhân viên'),
          t('org.title.POST_GRADE_NAME', 'Chức vụ'),
          t('org.title.ORSER_START_DATE', 'Thời gian'),
          t('org.title.EXPERIENCE_TYPE_NAME', 'Quyết định'),
          t('org.title.TRANS_REASON_NAME', 'Lý do'),
          `${t('org.title.dept', 'Phòng ban')} - ${before}`,
          `${t('org.title.dept', 'Phòng ban')} - ${now}`,
          `${t('org.title.COST_CENTER', 'Mã chi phí')} - ${before}`,
          `${t('org.title.COST_CENTER', 'Mã chi phí')} - ${now}`,
          t('org.title.UPDATED_IP', 'Người thay đổi'),
          t('org.title.UPDATE_DATE', 'Thời gian thay đổi'),
        ],
      ],
      this.rows().map((r, i) => [
        i + 1,
        r.localName,
        r.empId,
        r.postGradeName,
        r.startDate,
        r.experienceTypeName,
        r.remark,
        r.oldDeptName,
        r.deptName,
        r.oldCostCenterName,
        r.costCenterName,
        r.updatedBy,
        r.updateDate,
      ]),
    );
  }

  /** Bản cũ: "Tiếp theo" mở Lịch sử thay đổi - phòng ban (kèm phiên bản đang xem). */
  protected nextStage(): void {
    const no = this.resumeNo();
    const path = '/org/orgManage/viewOrgChangeInfoList' + (no ? `?RESUME_NO=${encodeURIComponent(no)}` : '');
    this.tabs.openTab(path, this.i18n.t('org.title.UPDATE_RESUME_DEPT', 'Lịch sử thay đổi-phòng ban'), 'route');
  }
}
