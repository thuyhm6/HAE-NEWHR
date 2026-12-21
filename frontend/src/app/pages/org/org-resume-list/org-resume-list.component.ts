import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';

import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../../core/config/table-pagination.config';
import { I18nService } from '../../../i18n/i18n.service';
import { AttendanceExForBatchService, SyCodeOption } from '../../ess/attendance-ex-for-batch/attendance-ex-for-batch.service';
import { RESUME_CONFIRMED, WriteResponse } from '../org-change-process.service';
import { exportRowsToXlsx } from '../org-table-export.util';
import { OrgResumeFile, OrgResumeListService, OrgResumeRow } from './org-resume-list.service';
import { QuickFilterComponent } from '../../../shared/quick-filter/quick-filter.component';
import { quickFilterRows } from '../../../shared/ess-list-utils';

/** Mã cha "Loại hình thay đổi" (EXPERIENCE_TYPE) và "Trạng thái" (ACTIVITY) - đúng parentNo bản cũ. */
const EXPERIENCE_TYPE_PARENT = '14013935';
const ACTIVITY_PARENT = '14013946';
/** Trạng thái mặc định khi thêm mới (insertResumeInfo cũ ghi cứng '14013948'). */
const ACTIVITY_NEW = '14013948';

interface ResumeForm {
  seq: string | null;
  no: string;
  changeDate: Date | null;
  experienceType: string | null;
  resumeName: string;
  isCurrentOrg: string | null;
  activity: string | null;
  changeReason: string;
  remark: string;
  updatedBy: string;
  updateDate: string;
}

/**
 * Danh sách yêu cầu thay đổi tổ chức (/org/orgManage/viewResumeList) - port viewResumeList.jsp +
 * viewAddResumeInfo.jsp dự án cũ: bảng bên trái, bấm dòng mở form chi tiết bên phải (mặc định dòng đầu).
 * Thêm mới lấy mã GET_RESUME_NO + ngày hiện tại; chỉ thêm được khi mọi phiên bản đã xác nhận (14013947).
 * Không cho lưu phiên bản đã xác nhận, không cho xóa tổ chức hiện tại. File đính kèm APPLY_TYPE = 'RESUME'.
 */
@Component({
  selector: 'app-org-resume-list',
  standalone: true,
  imports: [
    NzModalModule,
    QuickFilterComponent,
    CommonModule,
    FormsModule,
    NzButtonModule,
    NzCheckboxModule,
    NzDatePickerModule,
    NzIconModule,
    NzInputModule,
    NzSelectModule,
    NzTableModule,
  ],
  templateUrl: './org-resume-list.component.html',
  styleUrl: './org-resume-list.component.scss',
})
export class OrgResumeListComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;

  private readonly service = inject(OrgResumeListService);
  private readonly codeService = inject(AttendanceExForBatchService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  protected readonly i18n = inject(I18nService);

  protected readonly rows = signal<OrgResumeRow[]>([]);

  /** Lọc nhanh trên dữ liệu đã tải. */
  protected readonly quickFilter = signal('');
  protected readonly filteredRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly experienceTypes = signal<SyCodeOption[]>([]);
  protected readonly activities = signal<SyCodeOption[]>([]);
  /** 'both' = bảng + form, 'list' = chỉ bảng, 'detail' = chỉ form (thay các nút thu/mở layout bản cũ). */
  protected readonly layout = signal<'both' | 'list' | 'detail'>('both');

  protected readonly form = signal<ResumeForm | null>(null);
  protected readonly files = signal<OrgResumeFile[]>([]);
  /** File chọn trước khi lưu bản ghi mới (bản cũ uploadAttDialogInsert_new) - upload sau khi có SEQ. */
  protected readonly pendingFiles = signal<File[]>([]);
  protected readonly checkedFiles = signal<Set<string>>(new Set());

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    try {
      const [types, activities] = await Promise.all([
        this.codeService.getCodeList(EXPERIENCE_TYPE_PARENT),
        this.codeService.getCodeList(ACTIVITY_PARENT),
      ]);
      this.experienceTypes.set(types ?? []);
      this.activities.set(activities ?? []);
    } catch {
      this.experienceTypes.set([]);
      this.activities.set([]);
    }
    await this.load();
  }

  protected codeLabel(c: SyCodeOption): string {
    return c.codeName || c.nameVi || c.codeNo;
  }

  protected isConfirmed(): boolean {
    return this.form()?.activity === RESUME_CONFIRMED;
  }

  protected activityName(code: string | null | undefined): string {
    const found = this.activities().find((a) => a.codeNo === code);
    return found ? this.codeLabel(found) : '';
  }

  /** Tải danh sách; selectSeq = dòng cần mở lại sau khi lưu, mặc định dòng đầu như bản cũ. */
  protected async load(selectSeq?: string | null): Promise<void> {
    this.loading.set(true);
    try {
      const list = (await this.service.getList()) ?? [];
      this.rows.set(list);
      const target = list.find((r) => r.seq === selectSeq) ?? list[0];
      if (target) {
        await this.selectRow(target);
      } else {
        this.form.set(null);
        this.files.set([]);
      }
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.loading.set(false);
    }
  }

  protected async selectRow(row: OrgResumeRow): Promise<void> {
    this.form.set({
      seq: row.seq,
      no: row.no ?? '',
      changeDate: this.parseDate(row.changeDate),
      experienceType: row.experienceType ?? null,
      resumeName: row.resumeName ?? '',
      isCurrentOrg: row.isCurrentOrg ?? null,
      activity: row.activity ?? null,
      changeReason: row.changeReason ?? '',
      remark: row.remark ?? '',
      updatedBy: `${row.localName ?? ''} ${row.updatedIp ?? ''}`.trim(),
      updateDate: row.updateDate ?? '',
    });
    this.pendingFiles.set([]);
    this.checkedFiles.set(new Set());
    await this.loadFiles(row.seq);
  }

  /** Thêm mới: bản cũ openOnRight('viewAddResumeInfo?SEQ=0') - mã GET_RESUME_NO + ngày hôm nay. */
  protected async add(): Promise<void> {
    try {
      const defaults = await this.service.getNewDefaults();
      this.form.set({
        seq: null,
        no: defaults?.no ?? '',
        changeDate: this.parseDate(defaults?.changeDate) ?? new Date(),
        experienceType: null,
        resumeName: '',
        isCurrentOrg: null,
        activity: null,
        changeReason: '',
        remark: '',
        updatedBy: '',
        updateDate: '',
      });
      this.files.set([]);
      this.pendingFiles.set([]);
      this.checkedFiles.set(new Set());
      if (this.layout() === 'list') this.layout.set('both');
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    }
  }

  /** Đúng validateAddResumeInfoCallback bản cũ (kiểm tra lại ở backend). */
  protected save(): void {
    const f = this.form();
    if (!f) return;
    if (!f.seq && this.rows().some((r) => r.activity !== RESUME_CONFIRMED)) {
      this.message.error(
        this.i18n.t(
          'org.orgManage.COMPLETE_DELETE_THEN_ADD.Z',
          'Không thể thêm mới vì tổ chức chưa hoàn thành thay đổi hoặc chưa xóa!',
        ),
      );
      return;
    }
    if (!f.experienceType) {
      this.message.error(this.i18n.t('org.title.EXPERIENCE_TYPE_ISNOTNULL', 'Loại hình thay đổi không được trống'));
      return;
    }
    if (!f.no.trim()) {
      this.message.error(this.i18n.t('org.title.ORG_CHANGE_NO', 'Mã thay đổi') + ': ' + this.requiredText());
      return;
    }
    if (!f.changeDate) {
      this.message.error(this.i18n.t('org.title.DATE', 'Thời gian') + ': ' + this.requiredText());
      return;
    }
    if (f.activity === RESUME_CONFIRMED) {
      this.message.error(this.i18n.t('org.orgManage.ADD_NEW_ORGANIZATION.Z', 'Thêm mới 1 tổ chức'));
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('org.title.SAVE_CONFIRM', 'Đồng ý lưu không?'),
      nzOnOk: () => this.doSave(f),
    });
  }

  private async doSave(f: ResumeForm): Promise<void> {
    this.saving.set(true);
    try {
      const res = await this.service.save({
        seq: f.seq,
        no: f.no.trim(),
        changeDate: this.formatDate(f.changeDate),
        experienceType: f.experienceType ?? '',
        resumeName: f.resumeName,
        changeReason: f.changeReason,
        remark: f.remark,
        activity: f.activity,
      });
      if (!res?.success) {
        this.showError(res);
        return;
      }
      const seq = res.seq ?? f.seq;
      const pending = this.pendingFiles();
      if (seq && pending.length > 0) {
        const up = await this.service.uploadFiles(seq, pending);
        if (!up?.success) this.showError(up);
      }
      this.message.success(this.i18n.t(res.messageKey ?? '', 'Thao tác thành công'));
      await this.load(seq);
    } catch {
      this.message.error(this.i18n.t('liang.alert.message.ess.trans.operation_failure', 'Thao tác thất bại'));
    } finally {
      this.saving.set(false);
    }
  }

  /** Đúng validateDeleteResumeInfoCallback bản cũ: không xóa tổ chức hiện tại. */
  protected remove(): void {
    const f = this.form();
    if (!f?.seq) return;
    if (f.isCurrentOrg === 'Y') {
      this.message.error(this.i18n.t('org.orgManage.ORGANIZATION.NOT.DELETE.Z', 'Tổ chức hiện tại không thể xóa'));
      return;
    }
    const seq = f.seq;
    this.modal.confirm({
      nzTitle: this.i18n.t('button.delete.sure', 'Đồng ý xóa không?'),
      nzOkDanger: true,
      nzOnOk: async () => {
        try {
          const res = await this.service.delete(seq);
          if (!res?.success) {
            this.showError(res);
            return;
          }
          this.message.success(this.i18n.t(res.messageKey ?? '', 'Thao tác thành công'));
          await this.load();
        } catch {
          this.message.error(this.i18n.t('liang.alert.message.ess.trans.operation_failure', 'Thao tác thất bại'));
        }
      },
    });
  }

  // ===== File đính kèm =====

  private async loadFiles(seq: string | null): Promise<void> {
    if (!seq) {
      this.files.set([]);
      return;
    }
    try {
      this.files.set((await this.service.getFiles(seq)) ?? []);
    } catch {
      this.files.set([]);
    }
  }

  protected async onFilesPicked(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const picked = Array.from(input.files ?? []);
    input.value = '';
    if (picked.length === 0) return;
    const f = this.form();
    if (!f) return;
    if (!f.seq) {
      this.pendingFiles.set([...this.pendingFiles(), ...picked]);
      return;
    }
    try {
      const res = await this.service.uploadFiles(f.seq, picked);
      if (!res?.success) {
        this.showError(res);
        return;
      }
      await this.loadFiles(f.seq);
    } catch {
      this.message.error(this.i18n.t('liang.alert.message.ess.trans.operation_failure', 'Thao tác thất bại'));
    }
  }

  protected isFileChecked(key: string): boolean {
    return this.checkedFiles().has(key);
  }

  protected toggleFile(key: string, checked: boolean): void {
    const next = new Set(this.checkedFiles());
    if (checked) next.add(key);
    else next.delete(key);
    this.checkedFiles.set(next);
  }

  /** Bản cũ deleteAttList_new / deleteAttListInsert_new: xóa các file đã tick. */
  protected deleteFiles(): void {
    const checked = this.checkedFiles();
    if (checked.size === 0) {
      this.message.warning(this.i18n.t('js.upload.msg.firstSelectDelete', 'Xin chọn file cần xóa'));
      return;
    }
    const f = this.form();
    if (!f) return;
    if (!f.seq) {
      this.pendingFiles.set(this.pendingFiles().filter((_, i) => !checked.has(`p${i}`)));
      this.checkedFiles.set(new Set());
      return;
    }
    const seq = f.seq;
    this.modal.confirm({
      nzTitle: this.i18n.t('js.upload.msg.confirmToDelete', 'Đồng ý xóa?'),
      nzOkDanger: true,
      nzOnOk: async () => {
        try {
          for (const fileNo of checked) {
            const res = await this.service.deleteFile(fileNo);
            if (!res?.success) this.showError(res);
          }
        } catch {
          this.message.error(this.i18n.t('liang.alert.message.ess.trans.operation_failure', 'Thao tác thất bại'));
        }
        this.checkedFiles.set(new Set());
        await this.loadFiles(seq);
      },
    });
  }

  protected fileUrl(fileNo: string): string {
    return this.service.fileDownloadUrl(fileNo);
  }

  // ===== Xuất Excel (thay /disc/autoExcel/exportLOtImportExcel?SQL_SEQMEAN=5) =====

  protected exportExcel(): void {
    const t = (k: string, fb: string) => this.i18n.t(k, fb);
    exportRowsToXlsx(
      'yeu_cau_thay_doi_to_chuc.xlsx',
      'ResumeList',
      [
        [
          'No.',
          t('org.title.DATE', 'Thời gian'),
          t('org.orgManage.GAIBIAN_NAME.Z', 'Tên thay đổi'),
          t('org.title.ORG_CHANGE_NO', 'Mã thay đổi'),
          t('org.title.status', 'Trạng thái'),
          t('org.title.IS_CURRENT_ORG', 'Tổ chức'),
          t('org.title.REMARK', 'Ghi chú'),
          t('org.orgManage.GAIBIAN_YUANYIN.Z', 'Lý do'),
          t('org.title.COPY_ORG_CODE', 'Sao chép tổ chức cũ'),
          t('org.title.UPDATED_IP', 'Người thay đổi'),
          t('org.title.UPDATE_DATE', 'Thời gian thay đổi'),
        ],
      ],
      this.rows().map((r, i) => [
        i + 1,
        r.changeDate,
        r.resumeName,
        r.no,
        r.activityName,
        r.isCurrentOrg,
        r.remark,
        r.changeReason,
        r.fromNo,
        `${r.localName ?? ''} ${r.updatedIp ?? ''}`.trim(),
        r.updateDate,
      ]),
    );
  }

  // ===== Tiện ích =====

  private requiredText(): string {
    return this.i18n.t('common.required', 'Bắt buộc nhập');
  }

  private showError(res: WriteResponse | null | undefined): void {
    if (res?.errorKey) {
      this.message.error(this.i18n.t(res.errorKey, res.message ?? ''));
    } else if (res?.message) {
      this.message.error(res.message);
    } else {
      this.message.error(
        this.i18n.t(res?.messageKey ?? 'liang.alert.message.ess.trans.operation_failure', 'Thao tác thất bại'),
      );
    }
  }

  /** CHANGE_DATE lưu VARCHAR2 dạng DD/MM/YYYY. */
  private parseDate(value: string | null | undefined): Date | null {
    if (!value) return null;
    const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(value.trim());
    if (m) return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  private formatDate(d: Date | null): string {
    if (!d) return '';
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    return `${dd}/${mm}/${d.getFullYear()}`;
  }

  protected readonly activityNew = ACTIVITY_NEW;
}
