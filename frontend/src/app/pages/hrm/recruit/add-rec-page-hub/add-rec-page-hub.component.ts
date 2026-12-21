import { CommonModule, formatDate } from '@angular/common';
import { Component, ElementRef, OnInit, ViewChild, WritableSignal, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTooltipModule } from 'ng-zorro-antd/tooltip';

import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../../../core/config/table-pagination.config';
import { I18nService } from '../../../../i18n/i18n.service';
import { buildSqlMasterExportUrl, quickFilterRows } from '../../../../shared/ess-list-utils';
import { AttendanceExForBatchService, SyCodeOption } from '../../../ess/attendance-ex-for-batch/attendance-ex-for-batch.service';
import {
  REC_CODE,
  REC_EXPORT_SQL_SEQ,
  REC_FILE_DOWNLOAD_URL,
  REC_TEMPLATE_URL,
  RecEmployeeRow,
  RecEmployeeSaveItem,
  RecruitService,
  errorBody,
  shortText,
} from '../recruit.service';
import { QuickFilterComponent } from '../../../../shared/quick-filter/quick-filter.component';

/** Model form hồ sơ ứng viên (addSingleRecPageHub.jsp - nhánh HAE). */
interface RecForm {
  recEmployeeNo: string | null;
  empName: string;
  empTelphone: string;
  certNumber: string;
  idcardStartDate: Date | null;
  idcardAddress: string;
  empBirthday: Date | null;
  empAddress: string;
  sexCode: string | null;
  nationalityCode: string | null;
  maritalStatusCode: string | null;
  finalSchool: string;
  finalEduCode: string | null;
  subject: string;
  finalGradDate: Date | null;
  graduationAchievement: string | null;
  averageScore: string;
  languageAbility: string | null;
  workDuty: string;
  interviewPeriod: Date | null;
  oldCompany: string;
  filePath: string | null;
  fileName: string | null;
}

/** Hiển thị bảng / form: cả 2, chỉ danh sách (ẩn form) hoặc chỉ form (ẩn danh sách) - các nút thu gọn bản cũ. */
type PanelMode = 'both' | 'list' | 'form';

function emptyForm(): RecForm {
  return {
    recEmployeeNo: null,
    empName: '',
    empTelphone: '',
    certNumber: '',
    idcardStartDate: null,
    idcardAddress: '',
    empBirthday: null,
    empAddress: '',
    sexCode: null,
    nationalityCode: null,
    maritalStatusCode: null,
    finalSchool: '',
    finalEduCode: null,
    subject: '',
    finalGradDate: null,
    graduationAchievement: null,
    averageScore: '',
    languageAbility: null,
    workDuty: '',
    interviewPeriod: null,
    oldCompany: '',
    filePath: null,
    fileName: null,
  };
}

/**
 * Nhập hồ sơ ứng viên - port /hrm/recruit/addRecPageHub (addRecPageHub.jsp + addSingleRecPageHub.jsp,
 * AddRecPageHubCtroller) dự án Hanwha_HAE cũ.
 * - Trái: danh sách hồ sơ (bấm dòng để mở form), phải: form nhập/sửa; mở trang tự chọn hồ sơ đầu tiên.
 * - Toolbar: Tra cứu, Thêm mới, Xóa, Lưu, Bản mẫu, Chèn file (import Excel), Upload CV hàng loạt, Xuất Excel (SQL 345).
 * - Sau khi upload CV hàng loạt, cảnh báo các ứng viên chưa có CV (UPLOAD_STATUS=1 bản cũ).
 */
@Component({
  selector: 'app-add-rec-page-hub',
  standalone: true,
  imports: [
    QuickFilterComponent,
    CommonModule,
    FormsModule,
    NzButtonModule,
    NzCardModule,
    NzCheckboxModule,
    NzDatePickerModule,
    NzFormModule,
    NzGridModule,
    NzIconModule,
    NzInputModule,
    NzModalModule,
    NzSelectModule,
    NzSpinModule,
    NzTableModule,
    NzTooltipModule,
  ],
  templateUrl: './add-rec-page-hub.component.html',
  styleUrl: './add-rec-page-hub.component.scss',
})
export class AddRecPageHubComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;
  protected readonly shortText = shortText;

  private readonly service = inject(RecruitService);
  private readonly codeService = inject(AttendanceExForBatchService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  protected readonly i18n = inject(I18nService);

  @ViewChild('arphImportInput') private importInput?: ElementRef<HTMLInputElement>;
  @ViewChild('arphCvInput') private cvInput?: ElementRef<HTMLInputElement>;
  @ViewChild('arphCvBatchInput') private cvBatchInput?: ElementRef<HTMLInputElement>;

  // Danh mục mã
  protected readonly eduOptions = signal<SyCodeOption[]>([]);
  protected readonly languageOptions = signal<SyCodeOption[]>([]);
  protected readonly sexOptions = signal<SyCodeOption[]>([]);
  protected readonly nationalityOptions = signal<SyCodeOption[]>([]);
  protected readonly maritalOptions = signal<SyCodeOption[]>([]);
  protected readonly gradOptions = signal<SyCodeOption[]>([]);

  // Tra cứu
  protected readonly searchKey = signal('');
  protected readonly searchEdu = signal<string | null>(null);
  protected readonly searchLanguage = signal<string | null>(null);

  // Danh sách
  protected readonly rows = signal<RecEmployeeRow[]>([]);

  /** Lọc nhanh trên dữ liệu đã tải. */
  protected readonly quickFilter = signal('');
  protected readonly filteredRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));
  protected readonly loading = signal(false);
  protected readonly pageIndex = signal(1);
  protected readonly pageSize = signal(TABLE_DEFAULT_PAGE_SIZE);
  protected readonly selectedNo = signal<string | null>(null);
  protected readonly panelMode = signal<PanelMode>('both');

  // Form
  protected form: RecForm = emptyForm();
  protected readonly formLoading = signal(false);
  protected readonly saving = signal(false);
  protected readonly fileChecked = signal(false);
  protected readonly uploading = signal(false);
  protected readonly importing = signal(false);
  /** Người/thời gian thay đổi gần nhất của hồ sơ đang mở. */
  /** FILE_PATH đã lưu trong DB của hồ sơ đang mở (file mới upload chưa lưu thì chưa tải được). */
  private savedFilePath: string | null = null;
  protected readonly audit = signal<{ name: string; date: string } | null>(null);

  // Kết quả upload CV hàng loạt
  protected readonly cvResultVisible = signal(false);
  protected readonly cvUpdated = signal(0);
  protected readonly cvUnmatched = signal<string[]>([]);
  protected readonly cvMissingNames = signal<string[]>([]);

  protected readonly totalCount = computed(() => this.rows().length);

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    this.loadCodes();
    await this.search(true);
  }

  private loadCodes(): void {
    const load = (parent: string, target: WritableSignal<SyCodeOption[]>) =>
      this.codeService
        .getCodeList(parent)
        .then((list) => target.set(list ?? []))
        .catch(() => target.set([]));
    load(REC_CODE.finalEdu, this.eduOptions);
    load(REC_CODE.languageAbility, this.languageOptions);
    load(REC_CODE.sex, this.sexOptions);
    load(REC_CODE.nationality, this.nationalityOptions);
    load(REC_CODE.marital, this.maritalOptions);
    load(REC_CODE.graduationAchievement, this.gradOptions);
  }

  protected optionLabel(opt: SyCodeOption): string {
    return opt.codeName || opt.nameVi || opt.codeNo;
  }

  // ───────────── Danh sách ─────────────

  /** openFirst = true: mở form hồ sơ đầu tiên (như lúc mở trang bản cũ). */
  protected async search(openFirst = false): Promise<RecEmployeeRow[]> {
    this.loading.set(true);
    try {
      const list = await this.service.getRecPageList({
        key: this.searchKey(),
        finalEduCode: this.searchEdu() ?? undefined,
        languageAbility: this.searchLanguage() ?? undefined,
      });
      this.rows.set(list ?? []);
      this.pageIndex.set(1);
      if (openFirst) {
        const first = this.rows()[0];
        if (first) {
          await this.openRow(first);
        } else {
          this.addNew();
        }
      }
      return this.rows();
    } catch {
      this.rows.set([]);
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
      return [];
    } finally {
      this.loading.set(false);
    }
  }

  protected async openRow(row: RecEmployeeRow): Promise<void> {
    this.selectedNo.set(row.recEmployeeNo);
    this.formLoading.set(true);
    try {
      const d = await this.service.getRecPageInfo(row.recEmployeeNo);
      this.fillForm(d);
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.formLoading.set(false);
    }
  }

  private fillForm(d: RecEmployeeRow): void {
    this.form = {
      recEmployeeNo: d.recEmployeeNo,
      empName: d.empName ?? '',
      empTelphone: d.empTelphone ?? '',
      certNumber: d.certNumber ?? '',
      idcardStartDate: parseDmy(d.idcardStartDate),
      idcardAddress: d.idcardAddress ?? '',
      empBirthday: parseDmy(d.empBirthday),
      empAddress: d.empAddress ?? '',
      sexCode: d.sexCode || null,
      nationalityCode: d.nationalityCode || null,
      maritalStatusCode: d.maritalStatusCode || null,
      finalSchool: d.finalSchool ?? '',
      finalEduCode: d.finalEduCode || null,
      subject: d.subject ?? '',
      finalGradDate: parseMonth(d.finalGradDate),
      graduationAchievement: d.graduationAchievement || null,
      averageScore: d.averageScore ?? '',
      languageAbility: d.languageAbility || null,
      workDuty: d.workDuty ?? '',
      interviewPeriod: parseDmy(d.interviewPeriod),
      oldCompany: d.oldCompany ?? '',
      filePath: d.filePath || null,
      fileName: d.fileName || null,
    };
    this.fileChecked.set(false);
    this.savedFilePath = d.filePath || null;
    // Bản cũ: có UPDATED_BY thì hiện người sửa, ngược lại hiện người tạo
    this.audit.set(
      d.updatedBy
        ? { name: `${d.updatedName ?? ''}(${d.updatedBy})`, date: d.updateDate ?? '' }
        : d.createdBy
          ? { name: `${d.createdName ?? ''}(${d.createdBy})`, date: d.createDate ?? '' }
          : null,
    );
  }

  // ───────────── Toolbar ─────────────

  protected addNew(): void {
    this.selectedNo.set(null);
    this.form = emptyForm();
    this.fileChecked.set(false);
    this.audit.set(null);
    this.savedFilePath = null;
    if (this.panelMode() === 'list') this.panelMode.set('both');
  }

  protected confirmDelete(): void {
    const no = this.form.recEmployeeNo;
    if (!no) {
      this.message.warning(this.i18n.t('recruit.msg.selectResume', 'Vui lòng chọn hồ sơ ứng viên.'));
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('zxc.hrm.transferOrder.CONFIRM_DELETE', 'Đồng ý xóa không?'),
      nzOkDanger: true,
      nzOnOk: async () => {
        try {
          const res = await this.service.deleteRecPage(no);
          if (res.success) {
            this.message.success(this.i18n.t(res.messageKey ?? 'alert.message.delete_success', 'Xóa thành công!'));
            await this.search(true);
          } else {
            this.message.error(res.message || this.i18n.t(res.messageKey ?? 'alert.message.delete_fail', 'Xóa thất bại!'));
          }
        } catch (err) {
          const body = errorBody(err);
          this.message.error(body?.message || this.i18n.t('alert.message.delete_fail', 'Xóa thất bại!'));
        }
      },
    });
  }

  protected confirmSave(): void {
    const f = this.form;
    if (!f.empName.trim()) {
      this.message.warning(
        `${this.i18n.t('empsubject.candidateName', 'Họ tên')}: ${this.i18n.t('recruit.msg.required', 'Bắt buộc nhập')}`,
      );
      return;
    }
    if (!f.empTelphone.trim()) {
      this.message.warning(
        `${this.i18n.t('empsubject.officePhone', 'Điện thoại')}: ${this.i18n.t('recruit.msg.required', 'Bắt buộc nhập')}`,
      );
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('zxc.hr.viewEvaluate.title.SAVE_CONFIRM', 'Đồng ý lưu không?'),
      nzOnOk: () => this.save(),
    });
  }

  private async save(): Promise<void> {
    const f = this.form;
    const item: RecEmployeeSaveItem = {
      recEmployeeNo: f.recEmployeeNo,
      empName: f.empName.trim(),
      empTelphone: f.empTelphone.trim(),
      certNumber: f.certNumber.trim() || null,
      idcardStartDate: toDmy(f.idcardStartDate),
      idcardAddress: f.idcardAddress.trim() || null,
      empBirthday: toDmy(f.empBirthday),
      empAddress: f.empAddress.trim() || null,
      sexCode: f.sexCode,
      nationalityCode: f.nationalityCode,
      maritalStatusCode: f.maritalStatusCode,
      finalSchool: f.finalSchool.trim() || null,
      finalEduCode: f.finalEduCode,
      subject: f.subject.trim() || null,
      finalGradDate: f.finalGradDate ? formatDate(f.finalGradDate, 'MM/yyyy', 'en-US') : null,
      graduationAchievement: f.graduationAchievement,
      averageScore: f.averageScore.trim() || null,
      languageAbility: f.languageAbility,
      workDuty: f.workDuty.trim() || null,
      interviewPeriod: toDmy(f.interviewPeriod),
      oldCompany: f.oldCompany.trim() || null,
      filePath: f.filePath,
      fileName: f.fileName,
    };
    this.saving.set(true);
    try {
      const res = await this.service.saveRecPage(item);
      if (res.success) {
        this.message.success(this.i18n.t(res.messageKey ?? 'ar.alert.message.addempshift.success', 'Lưu thành công!'));
        const list = await this.search();
        const saved = list.find((r) => r.recEmployeeNo === res.recEmployeeNo);
        if (saved) await this.openRow(saved);
      } else {
        this.message.error(res.message || this.i18n.t(res.messageKey ?? 'alert.message.add_fail', 'Lưu thất bại!'));
      }
    } catch (err) {
      const body = errorBody(err);
      this.message.error(
        body?.message || this.i18n.t(body?.messageKey ?? 'alert.message.add_fail', 'Lưu thất bại!'),
      );
    } finally {
      this.saving.set(false);
    }
  }

  protected downloadTemplate(): void {
    window.location.href = REC_TEMPLATE_URL;
  }

  protected pickImportFile(): void {
    this.importInput?.nativeElement.click();
  }

  protected async onImportFile(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.xlsx')) {
      this.message.warning(this.i18n.t('recruit.msg.onlyXlsx', 'Chỉ hỗ trợ file Excel định dạng .xlsx.'));
      return;
    }
    this.importing.set(true);
    try {
      const res = await this.service.importRecPage(file);
      if (res.success) {
        this.message.success(
          `${this.i18n.t(res.messageKey ?? 'ar.alert.message.addempshift.success', 'Lưu thành công!')} (${res.count ?? 0})`,
        );
        await this.search(true);
      } else {
        this.showError(res.message || this.i18n.t(res.messageKey ?? 'ar.alert.message.excelimport.importfail', 'Nhập thất bại!'));
      }
    } catch (err) {
      const body = errorBody(err);
      this.showError(body?.message || this.i18n.t('ar.alert.message.excelimport.importfail', 'Nhập thất bại!'));
    } finally {
      this.importing.set(false);
    }
  }

  protected pickCvBatch(): void {
    this.cvBatchInput?.nativeElement.click();
  }

  protected async onCvBatchFiles(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    input.value = '';
    if (!files.length) return;
    this.uploading.set(true);
    try {
      const res = await this.service.uploadCvBatch(files);
      if (!res.success) {
        this.showError(res.message || this.i18n.t(res.messageKey ?? 'alert.message.add_fail', 'Lưu thất bại!'));
        return;
      }
      const list = await this.search(true);
      this.cvUpdated.set(res.updated ?? 0);
      this.cvUnmatched.set(res.unmatched ?? []);
      // Bản cũ (UPLOAD_STATUS=1): cảnh báo từng ứng viên chưa có CV
      this.cvMissingNames.set(list.filter((r) => !r.fileName).map((r) => r.empName ?? ''));
      this.cvResultVisible.set(true);
    } catch (err) {
      const body = errorBody(err);
      this.showError(body?.message || this.i18n.t('alert.message.add_fail', 'Lưu thất bại!'));
    } finally {
      this.uploading.set(false);
    }
  }

  protected exportExcel(): void {
    window.location.href = buildSqlMasterExportUrl(REC_EXPORT_SQL_SEQ, {
      KEY: this.searchKey().trim(),
      POST_TYPE_CODE: '',
      FINAL_EDU_CODE: this.searchEdu() ?? '',
      LANGUAGE_ABILITY: this.searchLanguage() ?? '',
    });
  }

  // ───────────── File CV trong form ─────────────

  protected pickCvFile(): void {
    this.cvInput?.nativeElement.click();
  }

  protected async onCvFile(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    this.uploading.set(true);
    try {
      const res = await this.service.uploadCvFile(file);
      if (res.success && res.filePath) {
        // Bản cũ chỉ giữ 1 file (FILE_PATH / FILE_NAME) - file mới thay file cũ, lưu khi bấm "Lưu"
        this.form.filePath = res.filePath;
        this.form.fileName = res.fileName ?? file.name;
        this.fileChecked.set(false);
      } else {
        this.message.error(res.message || this.i18n.t(res.messageKey ?? 'alert.message.add_fail', 'Lưu thất bại!'));
      }
    } catch (err) {
      const body = errorBody(err);
      this.message.error(body?.message || this.i18n.t('alert.message.add_fail', 'Lưu thất bại!'));
    } finally {
      this.uploading.set(false);
    }
  }

  protected removeCvFile(): void {
    if (!this.form.filePath || !this.fileChecked()) {
      this.message.warning(this.i18n.t('js.upload.msg.firstSelectDelete', 'Vui lòng chọn file cần xóa'));
      return;
    }
    this.form.filePath = null;
    this.form.fileName = null;
    this.fileChecked.set(false);
  }

  /** File đã lưu trong DB (chưa đổi trên form) mới tải được qua API. */
  protected canDownloadFile(): boolean {
    return !!this.form.recEmployeeNo && !!this.form.filePath && this.form.filePath === this.savedFilePath;
  }

  protected fileDownloadUrl(): string {
    return `${REC_FILE_DOWNLOAD_URL}?recEmployeeNo=${encodeURIComponent(this.form.recEmployeeNo ?? '')}`;
  }

  private showError(text: string): void {
    this.modal.error({
      nzTitle: this.i18n.t('common.error', 'Lỗi'),
      nzContent: `<div style="white-space: pre-wrap">${escapeHtml(text)}</div>`,
    });
  }
}

function toDmy(d: Date | null): string | null {
  return d ? formatDate(d, 'dd/MM/yyyy', 'en-US') : null;
}

function parseDmy(s?: string | null): Date | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec((s ?? '').trim());
  return m ? new Date(+m[3], +m[2] - 1, +m[1]) : null;
}

function parseMonth(s?: string | null): Date | null {
  const v = (s ?? '').trim();
  const m = /^(\d{2})\/(\d{4})$/.exec(v);
  if (m) return new Date(+m[2], +m[1] - 1, 1);
  return parseDmy(v);
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);
}
