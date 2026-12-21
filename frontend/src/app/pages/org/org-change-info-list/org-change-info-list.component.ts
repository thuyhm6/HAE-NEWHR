import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzTreeNodeOptions } from 'ng-zorro-antd/core/tree';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';

import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../../core/config/table-pagination.config';
import { I18nService } from '../../../i18n/i18n.service';
import { TabService } from '../../../shell/tab.service';
import { AttendanceExForBatchService, SyCodeOption } from '../../ess/attendance-ex-for-batch/attendance-ex-for-batch.service';
import { DeptChangeRow, OrgChangeProcessService, RESUME_CONFIRMED, ResumeOption } from '../org-change-process.service';
import { exportRowsToXlsx } from '../org-table-export.util';
import { DeptTreeSelectComponent } from '../../../shared/dept-tree-select/dept-tree-select.component';
import { QuickFilterComponent } from '../../../shared/quick-filter/quick-filter.component';
import { quickFilterRows } from '../../../shared/ess-list-utils';

/** Mã cha "Loại thay đổi" - đúng tag ait:SelectSyCodeByCpnyID parentNo="14013935" bản cũ. */
const CHANGE_TYPE_PARENT = '14013935';

/**
 * Lịch sử thay đổi - phòng ban (/org/orgManage/viewOrgChangeInfoList) - port viewOrgChangeInfoList.jsp dự
 * án cũ: lọc theo phòng ban Trước ('1') / Hiện tại ('0') + loại thay đổi; cột Ghi chú sửa trực tiếp trên bảng
 * (thay jQuery editable) và Lưu ghi chú toàn bộ các dòng như bản cũ.
 */
@Component({
  selector: 'app-org-change-info-list',
  standalone: true,
  imports: [
    NzModalModule,
    QuickFilterComponent,
    CommonModule,
    FormsModule,
    NzButtonModule,
    NzIconModule,
    NzInputModule,
    NzSelectModule,
    NzTableModule,
    DeptTreeSelectComponent,
  ],
  templateUrl: './org-change-info-list.component.html',
  styleUrl: './org-change-info-list.component.scss',
})
export class OrgChangeInfoListComponent implements OnInit {
  private readonly service = inject(OrgChangeProcessService);
  private readonly codeService = inject(AttendanceExForBatchService);
  private readonly route = inject(ActivatedRoute);
  private readonly tabs = inject(TabService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  protected readonly i18n = inject(I18nService);

  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;

  protected readonly resumes = signal<ResumeOption[]>([]);
  protected readonly resumeNo = signal<string | null>(null);
  protected readonly deptNodes = signal<NzTreeNodeOptions[]>([]);
  protected readonly changeTypes = signal<SyCodeOption[]>([]);

  protected flag: '1' | '0' = '1';
  protected deptNo: string | null = null;
  protected experienceType: string | null = null;

  protected readonly rows = signal<DeptChangeRow[]>([]);

  /** Lọc nhanh trên dữ liệu đã tải. */
  protected readonly quickFilter = signal('');
  protected readonly filteredRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);

  protected readonly confirmed = computed(
    () => this.resumes().find((r) => r.no === this.resumeNo())?.activity === RESUME_CONFIRMED,
  );

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    const queryResume = this.route.snapshot.queryParamMap.get('RESUME_NO');
    try {
      const [resumes, types] = await Promise.all([
        this.service.getResumes(),
        this.codeService.getCodeList(CHANGE_TYPE_PARENT),
      ]);
      this.resumes.set(resumes ?? []);
      this.changeTypes.set(types ?? []);
      this.resumeNo.set(resumes?.find((r) => r.no === queryResume)?.no ?? resumes?.[0]?.no ?? null);
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    }
    await this.loadDepts();
    await this.search();
  }

  protected resumeLabel(r: ResumeOption): string {
    return this.service.resumeLabel(r);
  }

  protected codeLabel(c: SyCodeOption): string {
    return c.codeName || c.nameVi || c.codeNo;
  }

  protected async onResumeChange(no: string | null): Promise<void> {
    this.resumeNo.set(no);
    this.deptNo = null;
    await this.loadDepts();
    await this.search();
  }

  private async loadDepts(): Promise<void> {
    try {
      this.deptNodes.set(this.service.buildDeptTree(await this.service.getResumeDepts(this.resumeNo())));
    } catch {
      this.deptNodes.set([]);
    }
  }

  protected async search(): Promise<void> {
    this.loading.set(true);
    try {
      this.rows.set(
        (await this.service.getDeptChangeList({
          resumeNo: this.resumeNo(),
          flag: this.flag,
          deptNo: this.deptNo,
          experienceType: this.experienceType,
        })) ?? [],
      );
    } catch {
      this.rows.set([]);
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.loading.set(false);
    }
  }

  protected save(): void {
    const items = this.rows().map((r) => ({ seq: r.seq, remark: r.remark ?? '' }));
    if (!items.length) {
      this.message.info(this.i18n.t('org.title.NOTSAVE_DATA', 'Không có dữ liệu cần lưu'));
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('org.title.SAVE_CONFIRM', 'Đồng ý lưu không?'),
      nzOnOk: async () => {
        this.saving.set(true);
        try {
          const res = await this.service.saveDeptChanges(this.resumeNo(), items);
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

  protected exportExcel(): void {
    const t = (k: string, f: string) => this.i18n.t(k, f);
    const before = t('org.title.before', 'Trước');
    const now = t('org.title.NOW', 'Hiện tại');
    exportRowsToXlsx(
      'lich_su_thay_doi_phong_ban.xlsx',
      'LichSuThayDoiPhongBan',
      [
        [
          'No.',
          `${before} - ${t('org.title.DEPT_ID', 'ID phòng ban')}`,
          `${before} - ${t('org.title.dept', 'Phòng ban')}`,
          `${now} - ${t('org.title.DEPT_ID', 'ID phòng ban')}`,
          `${now} - ${t('org.title.dept', 'Phòng ban')}`,
          t('org.title.EXPERIENCE_TYPE', 'Phân loại'),
          t('org.title.UPDATE_DATE', 'Thời gian thay đổi'),
          t('org.title.REMARK', 'Ghi chú'),
        ],
      ],
      this.rows().map((r, i) => [
        i + 1,
        r.deptNo,
        r.deptName,
        r.currentDeptNo,
        r.currentDeptName,
        r.experienceName,
        r.updateDate,
        r.remark,
      ]),
    );
  }

  /** Bản cũ: "Tiếp theo" quay về Quy trình thay đổi của phiên bản hiện tại. */
  protected nextStage(): void {
    const no = this.resumeNo();
    const path = '/org/orgManage/viewResumeProcess' + (no ? `?RESUME_NO=${encodeURIComponent(no)}` : '');
    this.tabs.openTab(path, this.i18n.t('org.title.ADAPTATION_PROCESS', 'Quy trình thay đổi'), 'route');
  }
}
