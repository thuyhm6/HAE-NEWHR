import { CommonModule } from '@angular/common';
import { Component, ElementRef, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzTreeNodeOptions } from 'ng-zorro-antd/core/tree';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalService } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTreeSelectModule } from 'ng-zorro-antd/tree-select';

import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../../core/config/table-pagination.config';
import { I18nService } from '../../../i18n/i18n.service';
import { TabService } from '../../../shell/tab.service';
import { AttendanceExForBatchService, SyCodeOption } from '../../ess/attendance-ex-for-batch/attendance-ex-for-batch.service';
import {
  CodeOption,
  ExperienceRow,
  OrgChangeProcessService,
  RESUME_CONFIRMED,
  ResumeOption,
} from '../org-change-process.service';
import { exportRowsToXlsx, printElement } from '../org-table-export.util';
import { EmpSearchInputComponent } from '../../../shared/emp-search-input/emp-search-input.component';
import { DeptTreeSelectComponent } from '../../../shared/dept-tree-select/dept-tree-select.component';
import { QuickFilterComponent } from '../../../shared/quick-filter/quick-filter.component';
import { quickFilterRows } from '../../../shared/ess-list-utils';

/** Mã cha + danh sách mã "Phân loại quyết định" - đúng tag ait:SelectSyCodeByCpnyID parentNo/include bản cũ. */
const EXPERIENCE_TYPE_PARENT = '14013956';
const EXPERIENCE_TYPE_INCLUDE = new Set(['400428', '400430', '400432', '400431', '400433']);

interface DetailForm {
  seq: string;
  startDate: string;
  experienceType: string | null;
  remark: string;
  deptNo: string | null;
  costCenter: string | null;
}

/**
 * Kiểm tra quyết định (/org/orgManage/viewOrgExperirnceInsideList) - port viewOrgExperirnceInsideList.jsp +
 * viewAddOrgExperirnceInsideInfo.jsp dự án cũ: bảng quyết định bên trái, bấm 1 dòng mở form "Trước/Sau" bên
 * phải (thay openOnRight AJAX). Lưu = cập nhật dòng đang chọn, Xóa = xóa mềm các dòng đã tick. Phiên bản đã
 * xác nhận (14013947) thì ẩn Lưu/Xóa đúng như bản cũ.
 */
@Component({
  selector: 'app-org-experience-inside-list',
  standalone: true,
  imports: [
    QuickFilterComponent,
    EmpSearchInputComponent,
    CommonModule,
    FormsModule,
    NzButtonModule,
    NzCheckboxModule,
    NzIconModule,
    NzInputModule,
    NzSelectModule,
    NzTableModule,
    NzTreeSelectModule, DeptTreeSelectComponent,
  ],
  templateUrl: './org-experience-inside-list.component.html',
  styleUrl: './org-experience-inside-list.component.scss',
})
export class OrgExperienceInsideListComponent implements OnInit {
  private readonly service = inject(OrgChangeProcessService);
  private readonly codeService = inject(AttendanceExForBatchService);
  private readonly route = inject(ActivatedRoute);
  private readonly tabs = inject(TabService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  protected readonly i18n = inject(I18nService);

  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;

  private readonly printArea = viewChild<ElementRef<HTMLElement>>('printArea');

  protected readonly resumes = signal<ResumeOption[]>([]);
  protected readonly resumeNo = signal<string | null>(null);
  protected readonly deptNodes = signal<NzTreeNodeOptions[]>([]);
  protected readonly experienceTypes = signal<SyCodeOption[]>([]);
  protected readonly costCenters = signal<CodeOption[]>([]);

  protected deptNo: string | null = null;
  protected keyword = '';
  protected experienceType: string | null = null;

  protected readonly rows = signal<ExperienceRow[]>([]);

  /** Lọc nhanh trên dữ liệu đã tải. */
  protected readonly quickFilter = signal('');
  protected readonly filteredRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly checked = signal<Set<string>>(new Set());
  protected readonly selected = signal<ExperienceRow | null>(null);
  protected form: DetailForm | null = null;

  /** 'both' | 'list' (ẩn form) | 'detail' (ẩn bảng) - thay nút thu/mở 2 bên của bản cũ. */
  protected readonly layout = signal<'both' | 'list' | 'detail'>('both');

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
      const [resumes, types, costCenters] = await Promise.all([
        this.service.getResumes(),
        this.codeService.getCodeList(EXPERIENCE_TYPE_PARENT),
        this.service.getCostCenters(),
      ]);
      this.resumes.set(resumes ?? []);
      this.experienceTypes.set((types ?? []).filter((t) => EXPERIENCE_TYPE_INCLUDE.has(t.codeNo)));
      this.costCenters.set(costCenters ?? []);
      const initial = resumes?.find((r) => r.no === queryResume)?.no ?? resumes?.[0]?.no ?? null;
      this.resumeNo.set(initial);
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

  /** Bản cũ: đổi phiên bản thì submit form ngay. */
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
      const list =
        (await this.service.getExperienceList({
          resumeNo: this.resumeNo(),
          deptNo: this.deptNo,
          keyword: this.keyword,
          experienceType: this.experienceType,
        })) ?? [];
      this.rows.set(list);
      this.checked.set(new Set());
      // Bản cũ: tải xong tự mở chi tiết dòng đầu tiên (SEQ = dòng 0).
      const keep = list.find((r) => r.seq === this.selected()?.seq);
      this.selectRow(keep ?? list[0] ?? null);
    } catch {
      this.rows.set([]);
      this.selectRow(null);
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.loading.set(false);
    }
  }

  protected selectRow(row: ExperienceRow | null): void {
    this.selected.set(row);
    this.form = row
      ? {
          seq: row.seq,
          startDate: row.startDate ?? '',
          experienceType: row.experienceType ?? null,
          remark: row.remark ?? '',
          deptNo: row.deptNo ?? null,
          costCenter: row.costCenter ?? null,
        }
      : null;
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

  protected deleteChecked(): void {
    const seqs = [...this.checked()];
    if (!seqs.length) {
      this.message.info(this.i18n.t('org.title.SELECT_DELETEDATA', 'Xin chọn dữ liệu cần xóa'));
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('button.delete.sure', 'Đồng ý xóa không?'),
      nzOnOk: async () => {
        try {
          const res = await this.service.deleteExperiences(this.resumeNo(), seqs);
          this.notify(res.success, res.messageKey, res.message, 'Xóa thành công!', 'Xóa thất bại!');
          if (res.success) await this.search();
        } catch {
          this.message.error(this.i18n.t('alert.message.delete_fail', 'Xóa thất bại!'));
        }
      },
    });
  }

  protected save(): void {
    const form = this.form;
    if (!form) {
      this.message.info(this.i18n.t('org.title.NOTSAVE_DATA', 'Không có dữ liệu cần lưu'));
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('org.title.SAVE_CONFIRM', 'Đồng ý lưu không?'),
      nzOnOk: async () => {
        this.saving.set(true);
        try {
          const res = await this.service.saveExperience({ ...form, resumeNo: this.resumeNo() });
          this.notify(res.success, res.messageKey, res.message, 'Thành công', 'Thất bại');
          if (res.success) await this.search();
        } catch {
          this.message.error(this.i18n.t('liang.alert.message.ess.trans.operation_failure', 'Thất bại'));
        } finally {
          this.saving.set(false);
        }
      },
    });
  }

  protected print(): void {
    printElement(this.printArea()?.nativeElement, this.i18n.t('org.title.ORDERS_CHECK', 'Kiểm tra quyết định'));
  }

  protected exportExcel(): void {
    const t = (k: string, f: string) => this.i18n.t(k, f);
    exportRowsToXlsx(
      'kiem_tra_quyet_dinh.xlsx',
      'KiemTraQuyetDinh',
      [
        [
          'No.',
          t('org.title.LOCAL_NAME', 'Họ tên'),
          t('org.title.EMPID', 'Mã nhân viên'),
          t('org.title.dept', 'Phòng ban'),
          t('org.title.POST_GRADE_NAME', 'Chức vụ'),
          t('org.title.EXPERIENCE_TYPE_NAME', 'Quyết định'),
          t('org.title.COST_CENTER', 'Mã chi phí'),
          t('org.title.UPDATED_IP', 'Người thay đổi'),
          t('org.title.UPDATE_DATE', 'Thời gian thay đổi'),
        ],
      ],
      this.rows().map((r, i) => [
        i + 1,
        r.localName,
        r.empId,
        r.deptName,
        r.postGradeName,
        r.experienceTypeName,
        r.costCenterName,
        r.updatedBy,
        r.updateDate,
      ]),
    );
  }

  /** Bản cũ: "Tiếp theo" mở tab Kiểm tra quyết định dự kiến với phiên bản hiện tại. */
  protected nextStage(): void {
    const no = this.resumeNo();
    const path = '/org/orgManage/viewOrgPreExperirnceInsideList' + (no ? `?RESUME_NO=${encodeURIComponent(no)}` : '');
    this.tabs.openTab(path, this.i18n.t('org.title.PRORDERS_CHECK', 'Kiểm tra quyết định dự kiến'), 'route');
  }

  private notify(ok: boolean, key: string | undefined, msg: string | undefined, okFb: string, failFb: string): void {
    if (ok) this.message.success(this.i18n.t(key || '', okFb));
    else this.message.error(msg || this.i18n.t(key || '', failFb));
  }
}
