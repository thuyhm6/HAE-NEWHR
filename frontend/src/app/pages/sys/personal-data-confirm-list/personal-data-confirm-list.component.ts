import { CommonModule, formatDate } from '@angular/common';
import { ChangeDetectorRef, Component, ElementRef, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzTableModule } from 'ng-zorro-antd/table';

import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../../core/config/table-pagination.config';
import { I18nService } from '../../../i18n/i18n.service';
import { PersonalDataConfirmListService, PersonalDataConfirmRow } from './personal-data-confirm-list.service';
import { EmpSearchInputComponent } from '../../../shared/emp-search-input/emp-search-input.component';
import { QuickFilterComponent } from '../../../shared/quick-filter/quick-filter.component';
import { quickFilterRows } from '../../../shared/ess-list-utils';

/** Nội dung mục 3 (10 mục đích) / mục 5 (3 ý) của phiếu - key có sẵn personalDataConfirm.* (popup xác nhận ở app-shell). */
const SECTION3_ITEMS = [
  'Quản lý quan hệ lao động, thực hiện hợp đồng, đánh giá hiệu suất',
  'Kê khai, tham gia bảo hiểm xã hội (BHXH)',
  'Mở tài khoản, chi trả lương qua ngân hàng',
  'Đăng ký mã số thuế TNCN, người phụ thuộc',
  'Tham gia bảo hiểm nhóm Hanwha Life và quản lý các chế độ ốm đau, thai sản, tai nạn lao động, khám sức khỏe định kỳ',
  'Đào tạo nâng cao trình độ chuyên môn, đào tạo cấp các loại chứng chỉ theo yêu cầu của pháp luật',
  'Tuân thủ quy định pháp luật như: phục vụ thanh tra, kiểm tra và báo cáo cơ quan nhà nước',
  'Liên hệ khẩn cấp, truyền thông nội bộ',
  'Cấp, quản trị tài khoản truy cập hệ thống Groupware/Mail/ERP/MES',
  'Chia sẻ, chuyển dữ liệu cho công ty mẹ tại Hàn Quốc nhằm phục vụ quản trị trong tập đoàn',
].map((fallback, i) => ({ key: `personalDataConfirm.section3.item${i + 1}`, fallback }));

const SECTION5_ITEMS = [
  'Quyền hạn: Tôi có quyền được biết, truy cập, chỉnh sửa, yêu cầu xóa dữ liệu, hạn chế hoặc phản đối xử lý dữ liệu, rút lại sự đồng ý (bằng văn bản) và các quyền khác quy định tại Nghị định 356/2025/NĐ-CP.',
  'Lưu ý về rút lại sự đồng ý: Tôi hiểu rằng việc rút lại sự đồng ý không làm ảnh hưởng đến tính hợp pháp của việc xử lý dữ liệu đã thực hiện trước đó, và Công ty vẫn có quyền tiếp tục xử lý các dữ liệu bắt buộc theo quy định của pháp luật về lao động, thuế, bảo hiểm và các bộ luật có liên quan khác.',
  'Nghĩa vụ: Tôi cam kết cung cấp thông tin/dữ liệu chính xác, trung thực và thông báo kịp thời cho Công ty khi có sự thay đổi.',
].map((fallback, i) => ({ key: `personalDataConfirm.section5.item${i + 1}`, fallback }));

/**
 * CSS cửa sổ in - lấy từ viewPersonalDataConfirmPrint.jsp bản cũ (A4, mỗi nhân viên 1 trang,
 * phiếu dài được tách trang theo từng mục và đánh số trang).
 */
const PRINT_STYLES = `
@page { size: A4; margin: 20mm; }
body { margin:0; padding:0; background:#eee; font-family:'Times New Roman', Times, serif; }
.pdl-print-bar { clear:both; padding:10px; text-align:center; border-bottom:1px solid #ccc; background:#fff; }
.pdl-print-bar button { padding:4px 18px; font-size:14px; cursor:pointer; }
.pdl-form { width:170mm; box-sizing:border-box; margin:0 auto; background:#fff; padding:10mm 12mm; }
.pdl-form h2 { text-align:center; font-size:19px; margin:0 0 14px 0; }
.pdl-form h4 { font-size:14px; font-weight:bold; margin:12px 0 5px 0; color:#111; }
.pdl-form ul { margin:0 0 6px 18px; padding:0; list-style:none; }
.pdl-form ul li { margin:3px 0; font-size:14px; line-height:1.6; }
.pdl-form p { margin:6px 0; line-height:1.6; font-size:14px; color:#222; }
.pdl-form-header { margin-bottom:10px; font-size:14px; }
.pdl-form-field { margin:3px 0; }
.pdl-form-agree { margin-top:10px; }
.pdl-form-agree label { font-weight:normal; margin-left:12px; }
.pdl-form-agree input[type=radio] { vertical-align:middle; margin-right:2px; }
.pdl-form-sign { margin-top:22px; text-align:right; font-size:14px; }
.pdl-form-sign > div { margin:2px 0; }
.pdl-form-sign-role { font-weight:bold; margin-top:6px !important; }
.pdl-form-sign-meta { color:#555; }
.pdl-print-wrap { margin:14px auto; page-break-after:always; }
.pdl-print-wrap:last-child { page-break-after:auto; }
.pdl-form-section { page-break-inside:avoid; }
.pdl-form-split { position:relative; min-height:257mm; }
.pdl-form-footer { position:absolute; left:0; right:0; bottom:6mm; text-align:center; font-size:12px; color:#555; }
@media print {
  .pdl-print-bar { display:none; }
  body { background:#fff; }
  .pdl-print-wrap { margin:0; }
}`;

/** Script tách trang (paginatePersonalDataConfirm bản cũ): mỗi .pdl-form-section giữ nguyên, sang trang mới nếu không đủ chỗ. */
const PRINT_SCRIPT = `
(function(){
  function mmToPx(mm){ return mm * 96 / 25.4; }
  var budget = mmToPx(257) - 28 - 20;
  Array.prototype.forEach.call(document.querySelectorAll('.pdl-print-wrap'), function(wrap){
    var page = wrap.querySelector('.pdl-form');
    if(!page || page.offsetHeight <= budget){ return; }
    var groups = [[]], used = 0;
    Array.prototype.forEach.call(page.children, function(child){
      var h = child.offsetHeight;
      if(used > 0 && used + h > budget){ groups.push([]); used = 0; }
      groups[groups.length - 1].push(child);
      used += h;
    });
    if(groups.length <= 1){ return; }
    var total = groups.length;
    groups.forEach(function(group, idx){
      var newWrap = wrap.cloneNode(false);
      var newPage = page.cloneNode(false);
      newPage.classList.add('pdl-form-split');
      group.forEach(function(child){ newPage.appendChild(child); });
      var footer = document.createElement('div');
      footer.className = 'pdl-form-footer';
      footer.textContent = (idx + 1) + '/' + total;
      newPage.appendChild(footer);
      newWrap.appendChild(newPage);
      wrap.parentNode.insertBefore(newWrap, wrap);
    });
    wrap.parentNode.removeChild(wrap);
  });
})();`;

/**
 * Danh sách xác nhận đồng ý xử lý dữ liệu cá nhân - port lại từ sys/notice/viewPersonalDataConfirmList.jsp
 * (+ dialog viewPersonalDataConfirmDetail.jsp, cửa sổ viewPersonalDataConfirmPrint.jsp) dự án Hanwha_HAE cũ.
 * - Tra cứu: họ tên / ID, ngày xác nhận từ - đến.
 * - Bấm vào dòng mở modal phiếu xác nhận; tick nhiều dòng rồi "In bản xác nhận" mở cửa sổ in (A4).
 * Nội dung phiếu dùng lại key personalDataConfirm.* (popup xác nhận ở app-shell).
 */
@Component({
  selector: 'app-personal-data-confirm-list',
  standalone: true,
  imports: [
    QuickFilterComponent,
    EmpSearchInputComponent,
    CommonModule,
    FormsModule,
    NzButtonModule,
    NzCardModule,
    NzDatePickerModule,
    NzFormModule,
    NzGridModule,
    NzIconModule,
    NzInputModule,
    NzModalModule,
    NzSpinModule,
    NzTableModule,
  ],
  templateUrl: './personal-data-confirm-list.component.html',
  styleUrl: './personal-data-confirm-list.component.scss',
})
export class PersonalDataConfirmListComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;
  protected readonly section3Items = SECTION3_ITEMS;
  protected readonly section5Items = SECTION5_ITEMS;

  private readonly service = inject(PersonalDataConfirmListService);
  private readonly message = inject(NzMessageService);
  private readonly cdr = inject(ChangeDetectorRef);
  protected readonly i18n = inject(I18nService);

  @ViewChild('pdlPrintArea') private printArea?: ElementRef<HTMLElement>;

  protected readonly searchKey = signal('');
  protected readonly searchFromDate = signal<Date | null>(null);
  protected readonly searchToDate = signal<Date | null>(null);

  protected readonly rows = signal<PersonalDataConfirmRow[]>([]);

  /** Lọc nhanh trên dữ liệu đã tải. */
  protected readonly quickFilter = signal('');
  protected readonly filteredRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));
  protected readonly loading = signal(false);
  protected readonly pageIndex = signal(1);
  protected readonly pageSize = signal(TABLE_DEFAULT_PAGE_SIZE);
  protected readonly checkedIds = signal<Set<string>>(new Set());
  protected readonly allChecked = computed(() => {
    const rows = this.filteredRows();
    return rows.length > 0 && rows.every((r) => this.checkedIds().has(r.personId));
  });
  protected readonly indeterminate = computed(() => {
    const n = this.filteredRows().filter((r) => this.checkedIds().has(r.personId)).length;
    return n > 0 && n < this.filteredRows().length;
  });

  protected readonly detailVisible = signal(false);
  protected readonly detailLoading = signal(false);
  protected readonly detail = signal<PersonalDataConfirmRow | null>(null);

  /** Các phiếu đang dựng để in (render ẩn rồi chép HTML sang cửa sổ in). */
  protected readonly printList = signal<PersonalDataConfirmRow[]>([]);
  protected readonly printing = signal(false);

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    await this.search();
  }

  // ===================== Tra cứu =====================

  protected async search(): Promise<void> {
    this.loading.set(true);
    try {
      const list = await this.service.getList({
        key: this.searchKey().trim(),
        fromDate: this.toDmy(this.searchFromDate()),
        toDate: this.toDmy(this.searchToDate()),
      });
      this.rows.set(list ?? []);
      this.pageIndex.set(1);
      this.checkedIds.set(new Set());
    } catch {
      this.rows.set([]);
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.loading.set(false);
    }
  }

  protected clearSearch(): void {
    this.searchKey.set('');
    this.searchFromDate.set(null);
    this.searchToDate.set(null);
    this.search();
  }

  protected onAllChecked(checked: boolean): void {
    this.checkedIds.set(checked ? new Set(this.filteredRows().map((r) => r.personId)) : new Set());
  }

  protected onItemChecked(personId: string, checked: boolean): void {
    const next = new Set(this.checkedIds());
    if (checked) next.add(personId);
    else next.delete(personId);
    this.checkedIds.set(next);
  }

  // ===================== Chi tiết =====================

  protected async openDetail(row: PersonalDataConfirmRow): Promise<void> {
    this.detail.set(row);
    this.detailVisible.set(true);
    this.detailLoading.set(true);
    try {
      const list = await this.service.getDetails([row.personId]);
      if (list?.length) this.detail.set(list[0]);
    } catch {
      // Giữ dữ liệu đã có trên lưới nếu không tải được chi tiết.
    } finally {
      this.detailLoading.set(false);
    }
  }

  /** "Hà Nội, ngày dd tháng MM năm yyyy" lấy từ ngày xác nhận (DD/MM/YYYY HH24:MI). */
  protected signPlaceText(confirmDate?: string): string {
    const m = /^(\d{2})\/(\d{2})\/(\d{4})/.exec(confirmDate ?? '');
    if (!m) return '';
    return this.i18n
      .t('pdl.form.place', 'Hà Nội, ngày {0} tháng {1} năm {2}')
      .replace('{0}', m[1])
      .replace('{1}', m[2])
      .replace('{2}', m[3]);
  }

  // ===================== In =====================

  protected async print(): Promise<void> {
    // Giữ thứ tự các dòng trên lưới như bản cũ ($(".j-pdcCheck:checked")).
    const ids = this.rows()
      .map((r) => r.personId)
      .filter((id) => this.checkedIds().has(id));
    if (!ids.length) {
      this.message.error(this.i18n.t('evs.viewEvsResult.QINGXIANGOUXUANYAODAYINDEDUIXIANG.a', 'Xin chọn đối tượng muốn in'));
      return;
    }
    // Mở cửa sổ ngay trong sự kiện click để không bị trình duyệt chặn popup.
    const win = window.open('', 'pdlPrintWindow', 'status=no,toolbar=no,menubar=no,scrollbars=yes,resizable=yes,width=860,height=700');
    if (!win) {
      this.message.error(this.i18n.t('pdl.msg.popupBlocked', 'Trình duyệt đã chặn cửa sổ in, vui lòng cho phép popup.'));
      return;
    }
    win.document.open();
    win.document.write(`<html><head><title>CHR-Hub</title></head><body>${this.escapeHtml(this.i18n.t('common.loading', 'Đang tải...'))}</body></html>`);
    win.document.close();
    this.printing.set(true);
    try {
      const list = await this.service.getDetails(ids);
      this.printList.set(list ?? []);
      // Chờ Angular render các phiếu vào vùng ẩn rồi chép HTML sang cửa sổ in.
      this.cdr.detectChanges();
      const body = this.printArea?.nativeElement.innerHTML ?? '';
      const printLabel = this.escapeHtml(this.i18n.t('hrm.approve.PRINTING', 'In'));
      win.document.open();
      win.document.write(
        `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>CHR-Hub</title><style>${PRINT_STYLES}</style></head>` +
          `<body><div class="pdl-print-bar"><button type="button" onclick="window.print()">${printLabel}</button></div>` +
          `${body}<script>${PRINT_SCRIPT}<\/script></body></html>`,
      );
      win.document.close();
      win.focus();
    } catch {
      win.close();
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.printList.set([]);
      this.printing.set(false);
    }
  }

  // ===================== Hỗ trợ =====================

  private toDmy(d: Date | null): string | undefined {
    return d ? formatDate(d, 'dd/MM/yyyy', 'en-US') : undefined;
  }

  private escapeHtml(text: string): string {
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
}
