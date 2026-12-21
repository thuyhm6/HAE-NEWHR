import { CommonModule, formatDate } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzTableModule } from 'ng-zorro-antd/table';

import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../../core/config/table-pagination.config';
import { I18nService } from '../../../i18n/i18n.service';
import { NTI_FILE_DOWNLOAD_URL, NoticeFile, NoticeInfoService, NoticeResponse, NoticeRow } from './notice-info.service';
import { QuickFilterComponent } from '../../../shared/quick-filter/quick-filter.component';
import { quickFilterRows } from '../../../shared/ess-list-utils';

/** menuNo menu ESS "Thông báo" (trang chủ ESS > Xem thêm) - bản cũ chỉ hiện thông báo ACTIVITY = 1. */
const ESS_NOTICE_MENU_NO = '2505';
/** FILE_NO video hướng dẫn được nhúng cứng trong viewNotice.jsp bản cũ. */
const LEGACY_VIDEO_FILE_NO = '23821';
const LEGACY_VIDEO_URL = '/resources/temp/files/HAE/training_2.mp4';
const MAX_UPLOAD_SIZE = 20 * 1024 * 1024;

interface NoticeForm {
  id: string;
  title: string;
  content: string;
  fromDate: Date | null;
  toDate: Date | null;
  orderNo: number | null;
}

function emptyForm(): NoticeForm {
  return { id: '', title: '', content: '', fromDate: null, toDate: null, orderNo: null };
}

function parseDmy(value?: string): Date | null {
  if (!value) return null;
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value.trim());
  return m ? new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1])) : null;
}

/**
 * Thông báo - port lại từ sys/notice/viewNoticeInfo.jsp (+ addNoticeInfoView.jsp,
 * updateNoticeInfoView.jsp, viewNotice.jsp) dự án Hanwha_HAE cũ.
 * - Tra cứu: tiêu đề, nội dung, ngày bắt đầu (> từ ngày), ngày kết thúc (< đến ngày).
 * - Lưới: Tiêu đề (đỏ nếu COLOR_FLAG = 1), Nội dung rút gọn, Thứ tự, Ngày bắt đầu/kết thúc, Pháp nhân;
 *   bấm tiêu đề/nội dung mở modal xem chi tiết (thay dialog viewNotice).
 * - Thêm / Sửa (1 dòng) / Xóa (các dòng tick); modal sửa quản lý file đính kèm (ESS_FILE 'notice').
 * - Mở từ trang chủ ESS (menuNo = 2505): chỉ xem thông báo đang hiệu lực, ẩn các nút cập nhật.
 */
@Component({
  selector: 'app-notice-info',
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
    NzInputNumberModule,
    NzModalModule,
    NzSpinModule,
    NzTableModule,
  ],
  templateUrl: './notice-info.component.html',
  styleUrl: './notice-info.component.scss',
})
export class NoticeInfoComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;

  private readonly service = inject(NoticeInfoService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly sanitizer = inject(DomSanitizer);
  protected readonly i18n = inject(I18nService);

  // ── Bộ lọc ──
  protected readonly searchTitle = signal('');
  protected readonly searchContent = signal('');
  protected readonly searchFromDate = signal<Date | null>(null);
  protected readonly searchToDate = signal<Date | null>(null);
  protected readonly menuNo = signal<string | null>(null);
  /** Trang ESS (menuNo 2505) chỉ xem - không thêm/sửa/xóa. */
  protected readonly readOnly = computed(() => this.menuNo() === ESS_NOTICE_MENU_NO);

  // ── Lưới ──
  protected readonly rows = signal<NoticeRow[]>([]);

  /** Lọc nhanh trên dữ liệu đã tải. */
  protected readonly quickFilter = signal('');
  protected readonly filteredRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));
  protected readonly loading = signal(false);
  protected readonly checkedIds = signal<Set<string>>(new Set());
  protected readonly allChecked = computed(() => {
    const rows = this.filteredRows();
    return rows.length > 0 && rows.every((r) => this.checkedIds().has(r.id));
  });
  protected readonly indeterminate = computed(() => {
    const n = this.filteredRows().filter((r) => this.checkedIds().has(r.id)).length;
    return n > 0 && n < this.filteredRows().length;
  });

  // ── Modal xem chi tiết (viewNotice.jsp) ──
  protected readonly viewVisible = signal(false);
  protected readonly viewLoading = signal(false);
  protected readonly viewNotice = signal<NoticeRow | null>(null);

  // ── Modal thêm / sửa ──
  protected readonly editVisible = signal(false);
  protected readonly editLoading = signal(false);
  protected readonly saving = signal(false);
  protected readonly form = signal<NoticeForm>(emptyForm());
  protected readonly isEdit = computed(() => !!this.form().id);
  protected readonly editFiles = signal<NoticeFile[]>([]);
  protected readonly checkedFileNos = signal<Set<string>>(new Set());
  protected readonly uploading = signal(false);

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      this.menuNo.set(params.get('menuNo'));
      this.search();
    });
  }

  // ===================== Tra cứu =====================

  protected async search(): Promise<void> {
    this.loading.set(true);
    try {
      const list = await this.service.getList({
        title: this.searchTitle().trim(),
        content: this.searchContent().trim(),
        fromDate: this.toDmy(this.searchFromDate()),
        toDate: this.toDmy(this.searchToDate()),
        menuNo: this.menuNo() ?? undefined,
      });
      this.rows.set(list ?? []);
      this.checkedIds.set(new Set());
    } catch {
      this.rows.set([]);
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.loading.set(false);
    }
  }

  protected clearSearch(): void {
    this.searchTitle.set('');
    this.searchContent.set('');
    this.searchFromDate.set(null);
    this.searchToDate.set(null);
    this.search();
  }

  protected onAllChecked(checked: boolean): void {
    this.checkedIds.set(checked ? new Set(this.filteredRows().map((r) => r.id)) : new Set());
  }

  protected onItemChecked(id: string, checked: boolean): void {
    const next = new Set(this.checkedIds());
    if (checked) next.add(id);
    else next.delete(id);
    this.checkedIds.set(next);
  }

  /** Bấm vào dòng = chọn dòng đó (giống target="ID" rel của bảng DWZ bản cũ). */
  protected selectRow(row: NoticeRow): void {
    if (this.readOnly()) return;
    this.checkedIds.set(new Set([row.id]));
  }

  // ===================== Xem chi tiết =====================

  protected async openView(row: NoticeRow, event?: Event): Promise<void> {
    event?.stopPropagation();
    this.viewNotice.set({ ...row, content: '', fileList: [] });
    this.viewVisible.set(true);
    this.viewLoading.set(true);
    try {
      this.viewNotice.set(await this.service.getDetail(row.id));
    } catch {
      this.message.error(this.i18n.t('dashboard.notice.notFound', 'Không tìm thấy thông báo.'));
      this.viewVisible.set(false);
    } finally {
      this.viewLoading.set(false);
    }
  }

  /** Nội dung soạn bằng xheditor bản cũ là HTML; nội dung nhập mới từ textarea là text thường. */
  protected isHtml(content?: string): boolean {
    return /<[a-z][\s\S]*>/i.test(content ?? '');
  }

  protected isVideo(file: NoticeFile): boolean {
    return file.fileNo === LEGACY_VIDEO_FILE_NO || /\.mp4$/i.test(file.fileName ?? file.fileUrl ?? '');
  }

  protected videoUrl(file: NoticeFile): string {
    return file.fileNo === LEGACY_VIDEO_FILE_NO ? LEGACY_VIDEO_URL : this.fileUrl(file);
  }

  /** FILE_URL bản cũ là đường dẫn tĩnh (/resources/...); file upload mới lưu tên UUID -> tải qua API. */
  protected fileUrl(file: NoticeFile): string {
    const url = file.fileUrl ?? '';
    return url.startsWith('/') && !url.startsWith('//') ? url : NTI_FILE_DOWNLOAD_URL + encodeURIComponent(file.fileNo);
  }

  protected fileFrameUrl(file: NoticeFile): SafeResourceUrl {
    return this.sanitizer.bypassSecurityTrustResourceUrl(`${this.fileUrl(file)}#toolbar=0`);
  }

  protected onVideoPlay(): void {
    this.service.addVideoView().catch(() => undefined);
  }

  /** Chặn chuột phải trên khung xem file (giống contextmenu preventDefault bản cũ). */
  protected preventContextMenu(event: Event): void {
    event.preventDefault();
  }

  // ===================== Thêm / Sửa =====================

  protected openAdd(): void {
    this.form.set(emptyForm());
    this.editFiles.set([]);
    this.checkedFileNos.set(new Set());
    this.editVisible.set(true);
  }

  protected async openEdit(): Promise<void> {
    const ids = [...this.checkedIds()];
    if (ids.length !== 1) {
      this.message.warning(this.i18n.t('common.selectRowRequired', 'Vui lòng chọn một bản ghi!'));
      return;
    }
    this.form.set(emptyForm());
    this.editFiles.set([]);
    this.checkedFileNos.set(new Set());
    this.editVisible.set(true);
    this.editLoading.set(true);
    try {
      const n = await this.service.getDetail(ids[0]);
      this.form.set({
        id: n.id,
        title: n.title ?? '',
        content: n.content ?? '',
        fromDate: parseDmy(n.fromDate),
        toDate: parseDmy(n.toDate),
        orderNo: n.orderNo != null && n.orderNo !== '' ? Number(n.orderNo) : null,
      });
      this.editFiles.set(n.fileList ?? []);
    } catch {
      this.message.error(this.i18n.t('dashboard.notice.notFound', 'Không tìm thấy thông báo.'));
      this.editVisible.set(false);
    } finally {
      this.editLoading.set(false);
    }
  }

  protected patchForm(patch: Partial<NoticeForm>): void {
    this.form.update((f) => ({ ...f, ...patch }));
  }

  protected closeEdit(): void {
    this.editVisible.set(false);
  }

  protected async save(): Promise<void> {
    const f = this.form();
    const title = f.title.trim();
    if (!title) {
      this.message.warning(this.i18n.t('nti.msg.titleRequired', 'Vui lòng nhập Tiêu đề.'));
      return;
    }
    if (title.length > 200) {
      this.message.warning(this.i18n.t('alert.message.canNotMoreThanFont.b', 'Không được vượt quá 200 từ'));
      return;
    }
    if (!f.fromDate || !f.toDate || f.orderNo == null) {
      this.message.warning(this.i18n.t('nti.msg.required', 'Vui lòng nhập đầy đủ Ngày bắt đầu, Ngày kết thúc và Thứ tự.'));
      return;
    }
    this.saving.set(true);
    try {
      const res = await this.service.save({
        id: f.id || undefined,
        title,
        content: f.content,
        fromDate: this.toDmy(f.fromDate)!,
        toDate: this.toDmy(f.toDate)!,
        orderNo: String(Math.trunc(f.orderNo)),
      });
      if (res.success) {
        this.message.success(this.i18n.t(res.messageKey ?? '', f.id ? 'Sửa thành công!' : 'Thêm thành công!'));
        this.editVisible.set(false);
        await this.search();
      } else {
        this.showFail(res, f.id ? 'Sửa thất bại!' : 'Lưu thất bại!');
      }
    } catch (e) {
      this.showFail(this.errorBody(e), f.id ? 'Sửa thất bại!' : 'Lưu thất bại!');
    } finally {
      this.saving.set(false);
    }
  }

  // ===================== Xóa =====================

  protected confirmDelete(): void {
    const ids = [...this.checkedIds()];
    if (!ids.length) {
      this.message.warning(this.i18n.t('ar.alert.message.viewArAnnualStandard.choosedelete', 'Xin chọn thông tin trước khi xóa!'));
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('common.confirmDelete', 'Bạn có chắc muốn xóa không?'),
      nzOkDanger: true,
      nzOnOk: () => this.doDelete(ids),
    });
  }

  private async doDelete(ids: string[]): Promise<void> {
    try {
      const res = await this.service.delete(ids);
      if (res.success) {
        this.message.success(this.i18n.t(res.messageKey ?? '', 'Xóa thành công!'));
        await this.search();
      } else {
        this.showFail(res, 'Xóa thất bại!');
      }
    } catch (e) {
      this.showFail(this.errorBody(e), 'Xóa thất bại!');
    }
  }

  // ===================== File đính kèm =====================

  protected onFileChecked(fileNo: string, checked: boolean): void {
    const next = new Set(this.checkedFileNos());
    if (checked) next.add(fileNo);
    else next.delete(fileNo);
    this.checkedFileNos.set(next);
  }

  protected async onFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    const id = this.form().id;
    if (!file || !id) return;
    if (file.size > MAX_UPLOAD_SIZE) {
      this.message.warning(this.i18n.t('common.fileTooLarge', 'File vượt quá dung lượng cho phép (20MB)'));
      return;
    }
    this.uploading.set(true);
    try {
      const res = await this.service.uploadFile(id, file);
      if (res.success) {
        this.message.success(this.i18n.t(res.messageKey ?? '', 'Lưu thành công!'));
        await this.reloadFiles(id);
      } else {
        this.showFail(res, 'Lưu thất bại!');
      }
    } catch (e) {
      this.showFail(this.errorBody(e), 'Lưu thất bại!');
    } finally {
      this.uploading.set(false);
    }
  }

  protected deleteFiles(): void {
    const fileNos = [...this.checkedFileNos()];
    if (!fileNos.length) {
      this.message.warning(this.i18n.t('js.upload.msg.firstSelectDelete', 'Xin chọn file cần xóa'));
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('js.upload.msg.confirmToDelete', 'Đồng ý xóa?'),
      nzOkDanger: true,
      nzOnOk: async () => {
        try {
          const res = await this.service.deleteFiles(fileNos);
          if (res.success) {
            this.message.success(this.i18n.t(res.messageKey ?? '', 'Xóa thành công!'));
            await this.reloadFiles(this.form().id);
          } else {
            this.showFail(res, 'Xóa thất bại!');
          }
        } catch (e) {
          this.showFail(this.errorBody(e), 'Xóa thất bại!');
        }
      },
    });
  }

  private async reloadFiles(id: string): Promise<void> {
    this.checkedFileNos.set(new Set());
    try {
      const n = await this.service.getDetail(id);
      this.editFiles.set(n.fileList ?? []);
    } catch {
      this.editFiles.set([]);
    }
  }

  // ===================== Hỗ trợ =====================

  private toDmy(d: Date | null): string | undefined {
    return d ? formatDate(d, 'dd/MM/yyyy', 'en-US') : undefined;
  }

  private errorBody(e: unknown): NoticeResponse {
    const body = (e as { error?: NoticeResponse })?.error;
    return body && typeof body === 'object' ? body : { success: false };
  }

  private showFail(res: NoticeResponse, fallback: string): void {
    const text = res.messageKey ? this.i18n.t(res.messageKey, fallback) : fallback;
    this.message.error(res.message ? `${text} ${res.message}` : text);
  }
}
