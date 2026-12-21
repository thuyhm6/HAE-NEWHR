import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzTableModule } from 'ng-zorro-antd/table';

import { I18nService } from '../../../i18n/i18n.service';
import { buildSqlMasterExportUrl, quickFilterRows } from '../../../shared/ess-list-utils';
import {
  EvsResume,
  EvsResumeFile,
  RESUME_FILE_DOWNLOAD_URL,
  ResumeListService,
  SyCodeOption,
} from './resume-list.service';

import { TABLE_PAGE_SIZE_OPTIONS, TABLE_DEFAULT_PAGE_SIZE } from '../../../core/config/table-pagination.config';
import { QuickFilterComponent } from '../../../shared/quick-filter/quick-filter.component';

const CYCLE_PARENT = '14015038';
const EVS_LEVEL_PARENT = '14015060';
/** Số lần đánh giá mặc định khi thêm mới (bản cũ selected="14015062"). */
const DEFAULT_EVS_LEVEL = '14015062';

function toDateOrNull(value: string | undefined): Date | null {
  if (!value) return null;
  const [d, m, y] = value.includes('/') ? value.split('/') : [];
  if (d && m && y) return new Date(Number(y), Number(m) - 1, Number(d));
  const dd = new Date(value);
  return isNaN(dd.getTime()) ? null : dd;
}

function toDdMmYyyy(value: Date | null): string {
  if (!value) return '';
  const d = String(value.getDate()).padStart(2, '0');
  const m = String(value.getMonth() + 1).padStart(2, '0');
  return `${d}/${m}/${value.getFullYear()}`;
}

/** File chờ upload khi đang Thêm mới (chưa có SEQ). */
interface PendingFile {
  key: number;
  file: File;
}

/**
 * Danh sách đánh giá (viewResumeList) - master-detail như bản cũ: bên trái danh sách đợt đánh giá,
 * bên phải form viewAddResumeInfo (sửa trực tiếp) + bảng file đính kèm. Xem resume-list.service.ts.
 */
@Component({
  selector: 'app-resume-list',
  standalone: true,
  imports: [
    QuickFilterComponent,
    CommonModule,
    FormsModule,
    NzButtonModule,
    NzCheckboxModule,
    NzDatePickerModule,
    NzIconModule,
    NzInputModule,
    NzInputNumberModule,
    NzModalModule,
    NzSelectModule,
    NzSpinModule,
    NzTableModule,
  ],
  templateUrl: './resume-list.component.html',
  styleUrl: './resume-list.component.scss',
})
export class ResumeListComponent implements OnInit {
  /** Danh sách số dòng/trang dùng chung - core/config/table-pagination.config.ts */
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;
  protected readonly downloadUrl = RESUME_FILE_DOWNLOAD_URL;

  private readonly service = inject(ResumeListService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  private readonly route = inject(ActivatedRoute);
  protected readonly i18n = inject(I18nService);

  private evsType = '';
  private pendingKey = 0;

  protected readonly searchYear = signal<number | null>(null);
  protected readonly searchCycle = signal<string | null>(null);
  protected readonly rows = signal<EvsResume[]>([]);

  /** Lọc nhanh trên dữ liệu đã tải. */
  protected readonly quickFilter = signal('');
  protected readonly filteredRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));
  protected readonly listLoading = signal(false);
  /** Thu gọn khung danh sách (nút collapse bản cũ). */
  protected readonly listCollapsed = signal(false);

  protected readonly cycleOptions = signal<SyCodeOption[]>([]);
  protected readonly monthOptions = signal<SyCodeOption[]>([]);
  protected readonly evsLevelOptions = signal<SyCodeOption[]>([]);
  protected readonly copyOptions = signal<EvsResume[]>([]);

  // ── Form chi tiết (viewAddResumeInfo) ──
  protected readonly detailLoading = signal(false);
  protected readonly saving = signal(false);
  protected readonly formSeq = signal('');
  protected readonly formActivity = signal('');
  protected readonly formResumeName = signal('');
  protected readonly formRemark = signal('');
  protected readonly formEvsCycle = signal<string | null>(null);
  protected readonly formEvsYear = signal<number | null>(null);
  protected readonly formEvsMonth = signal<string | null>(null);
  protected readonly formStandardDate = signal<Date | null>(null);
  protected readonly formEvsStartDate = signal<Date | null>(null);
  protected readonly formEvsEndDate = signal<Date | null>(null);
  protected readonly formEvsLevel = signal<string | null>(DEFAULT_EVS_LEVEL);
  protected readonly formCopyObject = signal<string | null>(null);

  // ── File đính kèm ──
  protected readonly files = signal<EvsResumeFile[]>([]);
  protected readonly pendingFiles = signal<PendingFile[]>([]);
  protected readonly checkedFiles = signal<Set<string>>(new Set());
  protected readonly uploading = signal(false);

  protected readonly isNew = computed(() => !this.formSeq());

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    this.evsType = this.route.snapshot.queryParamMap.get('evsType') || '';
    try {
      const [cycleList, levelList] = await Promise.all([
        this.service.getCodeList(CYCLE_PARENT),
        this.service.getCodeList(EVS_LEVEL_PARENT),
      ]);
      this.cycleOptions.set(cycleList);
      this.evsLevelOptions.set(levelList);
    } catch {
      // im lặng bỏ qua - danh sách tùy chọn trống không chặn chức năng chính
    }
    await this.loadCopyOptions();
    // Bản cũ mở sẵn chi tiết đợt đầu tiên của danh sách.
    await this.search(true);
  }

  /** selectFirst: chọn đợt đầu tiên sau khi tải (lần đầu vào trang / sau khi xóa). */
  async search(selectFirst = false): Promise<void> {
    this.listLoading.set(true);
    try {
      this.rows.set(await this.service.getList(this.evsType, this.searchYear()?.toString(), this.searchCycle() ?? undefined));
    } catch {
      this.rows.set([]);
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.listLoading.set(false);
    }
    if (selectFirst) {
      const first = this.rows()[0];
      if (first?.seq) await this.selectRow(first);
      else this.newForm();
    }
  }

  clearSearch(): void {
    this.searchYear.set(null);
    this.searchCycle.set(null);
    this.search();
  }

  /** Trạng thái như JSP cũ: 2 chuẩn bị, 3 đang tiến hành, 1/4 hoàn thành. */
  activityLabel(activity?: string): string {
    const a = String(activity ?? '');
    if (a === '2') return this.i18n.t('evs.viewResumeList.KAOHEZHUNBEIJIEDUAN.a', 'Giai đoạn chuẩn bị');
    if (a === '3') return this.i18n.t('evs.viewResumeList.KAOHEJINXINGJIEDUAN.a', 'Giai đoạn tiến hành');
    if (a === '4' || a === '1') return this.i18n.t('evs.viewResumeList.KAOHEWANCHENGJIEDUAN.a', 'Giai đoạn hoàn thành');
    return '';
  }

  exportUrl(): string {
    return buildSqlMasterExportUrl('60', { EVS_TYPE: this.evsType });
  }

  private async loadMonthOptions(cycleValue: string | null): Promise<void> {
    try {
      this.monthOptions.set(cycleValue ? await this.service.getCodeList(cycleValue) : []);
    } catch {
      this.monthOptions.set([]);
    }
  }

  async onCycleChange(value: string | null): Promise<void> {
    this.formEvsCycle.set(value);
    this.formEvsMonth.set(null);
    await this.loadMonthOptions(value);
  }

  private async loadCopyOptions(): Promise<void> {
    try {
      this.copyOptions.set(await this.service.getCopyOptions(this.evsType));
    } catch {
      this.copyOptions.set([]);
    }
  }

  /** Nút Thêm - bản cũ viewAddResumeInfo?SEQ=0: form trống, file chọn trước rồi upload sau khi lưu. */
  newForm(): void {
    this.formSeq.set('');
    this.formActivity.set('');
    this.formResumeName.set('');
    this.formRemark.set('');
    this.formEvsCycle.set(null);
    this.formEvsYear.set(null);
    this.monthOptions.set([]);
    this.formEvsMonth.set(null);
    this.formStandardDate.set(null);
    this.formEvsStartDate.set(null);
    this.formEvsEndDate.set(null);
    this.formEvsLevel.set(DEFAULT_EVS_LEVEL);
    this.formCopyObject.set(null);
    this.files.set([]);
    this.pendingFiles.set([]);
    this.checkedFiles.set(new Set());
  }

  /** Click 1 dòng bên trái - openOnRight(viewAddResumeInfo?SEQ=...) bản cũ. */
  async selectRow(row: EvsResume): Promise<void> {
    if (!row.seq) return;
    await this.loadDetail(row.seq);
  }

  private async loadDetail(seq: string): Promise<void> {
    this.detailLoading.set(true);
    try {
      const [r, files] = await Promise.all([this.service.getOne(seq, this.evsType), this.service.getFiles(seq)]);
      this.formSeq.set(r.seq ?? seq);
      this.formActivity.set(String(r.activity ?? ''));
      this.formResumeName.set(r.resumeName ?? '');
      this.formRemark.set(r.remark ?? '');
      this.formEvsCycle.set(r.evsCycle ?? null);
      await this.loadMonthOptions(r.evsCycle ?? null);
      this.formEvsMonth.set(r.evsMonth ?? null);
      this.formEvsYear.set(r.evsYear ? Number(r.evsYear) : null);
      this.formStandardDate.set(toDateOrNull(r.standardDate));
      this.formEvsStartDate.set(toDateOrNull(r.evsStartDate));
      this.formEvsEndDate.set(toDateOrNull(r.evsEndDate));
      this.formEvsLevel.set(r.evsLevel || DEFAULT_EVS_LEVEL);
      this.formCopyObject.set(r.copyObject ?? null);
      this.files.set(files);
      this.pendingFiles.set([]);
      this.checkedFiles.set(new Set());
    } catch {
      this.message.error(this.i18n.t('evs.manage.viewResumeList.msg.loadError', 'Lỗi khi tải thông tin đánh giá.'));
    } finally {
      this.detailLoading.set(false);
    }
  }

  /** Nút Lưu - validateAddEvsResumeInfoCallback bản cũ. */
  save(): void {
    const resumeName = this.formResumeName().trim();
    if (!resumeName) {
      this.message.warning(this.i18n.t('evs.manage.viewResumeList.msg.requiredResumeName', 'Vui lòng nhập Tên đánh giá.'));
      return;
    }
    if (!this.formStandardDate()) {
      this.message.warning(this.i18n.t('evs.manage.viewResumeList.msg.requiredStandardDate', 'Vui lòng nhập Ngày tiêu chuẩn.'));
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('ess.message.confirm_sava', 'Bạn có chắc muốn lưu không?'),
      nzOnOk: () => this.doSave(resumeName),
    });
  }

  private async doSave(resumeName: string): Promise<void> {
    this.saving.set(true);
    try {
      const res = await this.service.save({
        seq: this.formSeq() || undefined,
        resumeName,
        remark: this.formRemark().trim() || undefined,
        evsCycle: this.formEvsCycle() ?? undefined,
        evsYear: this.formEvsYear() != null ? String(this.formEvsYear()) : undefined,
        evsMonth: this.formEvsMonth() ?? undefined,
        standardDate: toDdMmYyyy(this.formStandardDate()),
        evsStartDate: toDdMmYyyy(this.formEvsStartDate()) || undefined,
        evsEndDate: toDdMmYyyy(this.formEvsEndDate()) || undefined,
        evsLevel: this.formEvsLevel() ?? undefined,
        copyObject: this.formCopyObject() ?? undefined,
        evsType: this.evsType,
      });
      if (res.success === false || !res.seq) {
        this.message.error(res.message || this.i18n.t(res.messageKey || 'alert.message.add_fail', 'Lưu thất bại!'));
        return;
      }
      // Đang Thêm mới: upload các file đã chọn trước sau khi có SEQ.
      const pending = this.pendingFiles();
      let failed = 0;
      for (const p of pending) {
        try {
          const up = await this.service.uploadFile(res.seq, p.file);
          if (up.success === false) failed++;
        } catch {
          failed++;
        }
      }
      this.message.success(this.i18n.t(res.messageKey || 'alert.message.add_success', 'Lưu thành công!'));
      if (failed) {
        this.message.warning(this.i18n.t('evs.manage.viewResumeList.msg.someFilesFailed', 'Một số file đính kèm chưa tải lên được.'));
      }
      await Promise.all([this.search(), this.loadCopyOptions()]);
      await this.loadDetail(res.seq);
    } catch {
      this.message.error(this.i18n.t('evs.manage.viewResumeList.msg.saveError', 'Lỗi khi lưu dữ liệu. Vui lòng thử lại.'));
    } finally {
      this.saving.set(false);
    }
  }

  /** Nút Xóa - validateDeleteEvsResumeInfoCallback bản cũ: xóa đợt đang mở bên phải. */
  deleteCurrent(): void {
    const seq = this.formSeq();
    if (!seq) {
      this.message.info(this.i18n.t('org.title.SELECT_DELETEDATA', 'Vui lòng chọn dữ liệu cần xóa'));
      return;
    }
    if (this.formActivity() === '4') {
      this.message.warning(this.i18n.t('sys.viewfileRoomList.PINGJIAJIESHUBUNENGSHANCHU.b', 'Đánh giá đã kết thúc, không thể xóa'));
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('js.upload.msg.confirmToDelete', 'Bạn có chắc muốn xóa?'),
      nzOkDanger: true,
      nzOnOk: async () => {
        try {
          const res = await this.service.delete(seq, this.evsType);
          if (res.success === false) {
            this.message.error(res.message || this.i18n.t(res.messageKey || 'alert.message.delete_fail', 'Xóa thất bại!'));
            return;
          }
          this.message.success(this.i18n.t(res.messageKey || 'alert.message.delete_success', 'Xóa thành công!'));
          await this.loadCopyOptions();
          await this.search(true);
        } catch {
          this.message.error(this.i18n.t('evs.manage.viewResumeList.msg.deleteError', 'Lỗi khi xóa dữ liệu. Vui lòng thử lại.'));
        }
      },
    });
  }

  // ── File đính kèm ──

  isFileChecked(key: string): boolean {
    return this.checkedFiles().has(key);
  }

  setFileChecked(key: string, checked: boolean): void {
    const set = new Set(this.checkedFiles());
    if (checked) set.add(key);
    else set.delete(key);
    this.checkedFiles.set(set);
  }

  /** Nút "Đính kèm file": đợt đã lưu thì upload ngay, đang thêm mới thì giữ lại chờ Lưu. */
  async onFilesSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const picked = Array.from(input.files ?? []);
    input.value = '';
    if (!picked.length) return;
    const seq = this.formSeq();
    if (!seq) {
      this.pendingFiles.update((list) => [...list, ...picked.map((file) => ({ key: ++this.pendingKey, file }))]);
      return;
    }
    this.uploading.set(true);
    try {
      for (const file of picked) {
        const res = await this.service.uploadFile(seq, file);
        if (res.success === false) {
          this.message.error(`${file.name}: ${res.message || this.i18n.t(res.messageKey || 'alert.message.add_fail', 'Lưu thất bại!')}`);
        }
      }
      this.files.set(await this.service.getFiles(seq));
    } catch {
      this.message.error(this.i18n.t('alert.message.add_fail', 'Lưu thất bại!'));
    } finally {
      this.uploading.set(false);
    }
  }

  /** Nút Xóa file - deleteAttList_new / deleteAttListInsert_new bản cũ. */
  deleteFiles(): void {
    const checked = this.checkedFiles();
    if (!checked.size) {
      this.message.info(this.i18n.t('js.upload.msg.firstSelectDelete', 'Vui lòng chọn file cần xóa'));
      return;
    }
    const seq = this.formSeq();
    if (!seq) {
      // Đang thêm mới: chỉ bỏ khỏi danh sách chờ (bản cũ cũng chỉ xóa dòng trên màn hình).
      this.pendingFiles.update((list) => list.filter((p) => !checked.has('p' + p.key)));
      this.checkedFiles.set(new Set());
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('js.upload.msg.confirmToDelete', 'Bạn có chắc muốn xóa?'),
      nzOkDanger: true,
      nzOnOk: async () => {
        try {
          const res = await this.service.deleteFiles(seq, [...checked]);
          if (res.success === false) {
            this.message.error(this.i18n.t(res.messageKey || 'alert.message.delete_fail', 'Xóa thất bại!'));
            return;
          }
          this.message.success(this.i18n.t(res.messageKey || 'alert.message.delete_success', 'Xóa thành công!'));
          this.checkedFiles.set(new Set());
          this.files.set(await this.service.getFiles(seq));
        } catch {
          this.message.error(this.i18n.t('alert.message.delete_fail', 'Xóa thất bại!'));
        }
      },
    });
  }
}
