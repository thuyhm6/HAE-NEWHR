import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzTreeNodeOptions } from 'ng-zorro-antd/core/tree';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzFormatEmitEvent, NzTreeModule } from 'ng-zorro-antd/tree';

import { AuthService } from '../../../auth/auth.service';
import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../../core/config/table-pagination.config';
import { I18nService } from '../../../i18n/i18n.service';
import {
  PaParamDownloadService,
  PaParamUploadItem,
  PaParamUploadResponse,
  PaParamUploadTempRow,
} from './pa-param-download.service';
import { QuickFilterComponent } from '../../../shared/quick-filter/quick-filter.component';
import { quickFilterRows } from '../../../shared/ess-list-utils';

/** Nhóm hạng mục theo ITEM_TYPE - thứ tự và key i18n giữ đúng viewPaParamDownloud.jsp bản cũ. */
const PPD_GROUPS: { type: string; key: string; fallback: string; cpnyOnly?: string }[] = [
  { type: '1', key: 'pa.viewPaParamDownloud.BIAOZHUNXIANGMU.C', fallback: 'Hạng mục tiêu chuẩn' },
  { type: '2', key: 'pa.viewPaMain.ZHIFUTIAOZHENGXIANGMU.C', fallback: 'Điều chỉnh trả lương' },
  { type: '3', key: 'pa.viewPaMain.ZHIFULIWAIXIANGMU.C', fallback: 'Trả lương ngoại lệ' },
  { type: '4', key: 'pa.viewPaMain.KOUCHUTIAOZHENGXIANGMU.C', fallback: 'Điều chỉnh khoản trừ' },
  { type: '5', key: 'pa.viewPaMain.KOUCHULIWAIXIANGMU.C', fallback: 'Khoản trừ ngoại lệ' },
  { type: '6', key: 'pa.viewPaMain.BAOXIANBIAOZHUNXIANGMU.C', fallback: 'Tiêu chuẩn bảo hiểm' },
  { type: '7', key: 'pa.viewPaMain.BAOXIANBUJIAOXIANGMU.C', fallback: 'Truy bù bảo hiểm' },
  { type: '8', key: 'pa.viewPaMain.BAOXIANBUKOUXIANGMU.C', fallback: 'Truy thu bảo hiểm' },
  { type: '9', key: 'pa.viewPaMain.BAOXIANLIWAIXIANGMU.C', fallback: 'Bảo hiểm ngoại lệ' },
  // Bản cũ chỉ hiện nhóm 10 với pháp nhân TSTO (c:if LoginUser.cpnyId == 'TSTO')
  { type: '10', key: 'ppd.group.manualStat', fallback: 'Hạng mục thống kê tải lên thủ công', cpnyOnly: 'TSTO' },
];

/** Tiền tố key của nút nhóm trên cây (không phải hạng mục) */
const PPD_GROUP_PREFIX = 'G_';

/**
 * Import dữ liệu lương nhiều hạng mục (/pa/workManagement/viewPaParamDownloud) - port từ
 * viewPaParamDownloud.jsp + viewPaParamUploudList.jsp dự án cũ:
 * - Trái: cây hạng mục theo nhóm, tick nhóm = tick tất cả hạng mục trong nhóm (selectAll bản cũ).
 * - "Bản mẫu": tải wage_upload.xlsx chỉ chứa các hạng mục đã tick trong dropdown "Item Select".
 * - "Chèn file": import vào bảng tạm, procedure kiểm tra lỗi, rồi mở "Kết quả nhập dữ liệu lương"
 *   (trang viewPaParamUploudList bản cũ) để xem lỗi và "Xác nhận tải lên".
 */
@Component({
  selector: 'app-pa-param-download',
  standalone: true,
  imports: [QuickFilterComponent, CommonModule, NzButtonModule, NzIconModule, NzModalModule, NzSpinModule, NzTableModule, NzTreeModule],
  templateUrl: './pa-param-download.component.html',
  styleUrl: './pa-param-download.component.scss',
})
export class PaParamDownloadComponent implements OnInit {
  private readonly service = inject(PaParamDownloadService);
  private readonly authService = inject(AuthService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  protected readonly i18n = inject(I18nService);

  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;

  protected readonly loadingItems = signal(false);
  protected readonly items = signal<PaParamUploadItem[]>([]);
  protected readonly checkedItemNos = signal<string[]>([]);
  protected readonly downloading = signal(false);

  protected readonly treeNodes = computed<NzTreeNodeOptions[]>(() => {
    const cpnyId = this.authService.currentUser()?.cpnyId;
    return PPD_GROUPS.filter((g) => !g.cpnyOnly || g.cpnyOnly === cpnyId).map((g) => {
      const children = this.items()
        .filter((it) => it.itemType === g.type)
        .map((it) => ({ key: it.paramItemNo, title: it.aliasName || it.paramItemNo, isLeaf: true }));
      return {
        key: PPD_GROUP_PREFIX + g.type,
        title: this.i18n.t(g.key, g.fallback),
        expanded: true,
        // Nhóm rỗng: không cho tick (tránh coi là hạng mục)
        disableCheckbox: !children.length,
        children,
      };
    });
  });

  // ── Import ──
  protected readonly importVisible = signal(false);
  protected readonly importFile = signal<File | null>(null);
  protected readonly importing = signal(false);

  // ── Kết quả import (viewPaParamUploudList bản cũ) ──
  protected readonly resultVisible = signal(false);
  protected readonly resultLoading = signal(false);
  protected readonly resultRows = signal<PaParamUploadTempRow[]>([]);

  /** Lọc nhanh trên dữ liệu đã tải. */
  protected readonly quickFilter = signal('');
  protected readonly filteredResultRows = computed(() => quickFilterRows(this.resultRows(), this.quickFilter()));
  protected readonly errorCount = signal(0);
  protected readonly confirming = signal(false);

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    if (!this.authService.currentUser()) {
      await this.authService.loadCurrentUser();
    }
    this.loadingItems.set(true);
    try {
      this.items.set(await this.service.getItemList());
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.loadingItems.set(false);
    }
  }

  /** Cập nhật danh sách hạng mục đã tick (chỉ lá, bỏ nút nhóm). */
  onTreeCheck(event: NzFormatEmitEvent): void {
    const keys: string[] = [];
    const walk = (nodes: NonNullable<NzFormatEmitEvent['nodes']>) => {
      for (const n of nodes) {
        if (n.key.startsWith(PPD_GROUP_PREFIX)) walk(n.children);
        else if (n.isChecked) keys.push(n.key);
      }
    };
    const root = event.node?.treeService?.rootNodes ?? [];
    walk(root);
    this.checkedItemNos.set(keys);
  }

  async downloadTemplate(): Promise<void> {
    const nos = this.checkedItemNos();
    if (!nos.length) {
      this.message.warning(this.i18n.t('ppd.msg.selectItem', 'Vui lòng chọn hạng mục cần tải bản mẫu!'));
      return;
    }
    this.downloading.set(true);
    try {
      await this.service.downloadTemplate(nos);
    } catch {
      this.message.error(this.i18n.t('common.error', 'Lỗi'));
    } finally {
      this.downloading.set(false);
    }
  }

  // ── Import ────────────────────────────────────────────────────────────────

  openImport(): void {
    this.importFile.set(null);
    this.importVisible.set(true);
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.importFile.set(input.files?.[0] ?? null);
  }

  async submitImport(): Promise<void> {
    const file = this.importFile();
    if (!file) return;
    this.importing.set(true);
    try {
      const res = await this.service.importExcel(file);
      if (res.success) {
        this.importVisible.set(false);
        await this.openResult();
      } else {
        this.showError(res);
      }
    } catch (e) {
      this.showError((e as HttpErrorResponse)?.error as PaParamUploadResponse);
    } finally {
      this.importing.set(false);
    }
  }

  private showError(res?: PaParamUploadResponse | null): void {
    const title = this.i18n.t(res?.messageKey || 'ar.alert.message.excelimport.importfail', 'Nhập thất bại!');
    if (res?.message && res.message.includes('\n')) {
      // Danh sách dòng lỗi -> hiển thị trong hộp thoại
      this.modal.error({ nzTitle: title, nzContent: res.message.replace(/\n/g, '<br/>') });
    } else {
      this.message.error(res?.messageKey ? title : res?.message || title);
    }
  }

  // ── Kết quả import / Xác nhận ─────────────────────────────────────────────

  async openResult(): Promise<void> {
    this.resultVisible.set(true);
    this.resultLoading.set(true);
    try {
      const res = await this.service.getResult();
      this.resultRows.set(res.rows ?? []);
      this.errorCount.set(res.errorCount ?? 0);
    } catch {
      this.resultRows.set([]);
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.resultLoading.set(false);
    }
  }

  confirmImport(): void {
    if (!this.resultRows().length) {
      this.message.warning(this.i18n.t('alert.message.Importing_data_error_please_again.b', 'Tải lên thất bại, xin tải lại!'));
      return;
    }
    if (this.errorCount() > 0) {
      this.message.error(
        this.i18n.t('alert.message.Importing_data_contains_error_data.b', 'Dữ liệu tải lên có dữ liệu lỗi, xin sửa lại sau đó tải lên!'),
      );
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('ar.viewPaParamUploudList.CONFIRM_IMPORT.b', 'Xác nhận tải lên') + '?',
      nzOnOk: async () => {
        this.confirming.set(true);
        try {
          const res = await this.service.confirm();
          if (res.success) {
            this.message.success(this.i18n.t(res.messageKey || 'ar.alert.message.excelimport.importsuccess', 'Nhập thành công'));
            this.resultVisible.set(false);
            this.resultRows.set([]);
          } else {
            this.message.error(this.i18n.t(res.messageKey || 'ar.alert.message.excelimport.importfail', res.message || 'Nhập thất bại!'));
          }
        } catch {
          this.message.error(this.i18n.t('ar.alert.message.excelimport.importfail', 'Nhập thất bại!'));
        } finally {
          this.confirming.set(false);
        }
      },
    });
  }

  /** MMYYYY -> MM/YYYY */
  monthLabel(v?: string): string {
    return v && /^\d{6}$/.test(v) ? `${v.substring(0, 2)}/${v.substring(2)}` : v ?? '';
  }
}
