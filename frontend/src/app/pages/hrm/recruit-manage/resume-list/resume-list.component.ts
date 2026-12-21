import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import * as XLSX from 'xlsx';

import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../../../core/config/table-pagination.config';
import { I18nService } from '../../../../i18n/i18n.service';
import { RecruitCodeService, SyCodeOption } from '../shared/recruit-code.service';
import { formatDdMmYyyy, parseDdMmYyyy } from '../shared/recruit-date.util';
import { ResumeActionResponse, ResumeListService, ResumeRow } from './resume-list.service';
import { QuickFilterComponent } from '../../../../shared/quick-filter/quick-filter.component';
import { quickFilterRows } from '../../../../shared/ess-list-utils';

/** Mã cha SY_CODE "Loại quyết định" (parentNo="14013956" ở JSP cũ). */
const REGISTER_TYPE_PARENT = '14013956';
const ACTIVITY_COMPLETED = '1';

/**
 * Tổng hợp quyết định (/hrm/recruitManage/viewResumeList) - port từ
 * WEB-INF/view/hrm/recruitManage/viewResumeList.jsp + viewAddResumeInfo.jsp dự án cũ.
 * Bố cục giữ nguyên: thanh tìm kiếm (Ngày đăng ký, Loại quyết định, Trạng thái) + thanh nút
 * (Tìm kiếm / Thêm / Xóa / Lưu / Xuất Excel), bảng bên trái, form chi tiết bên phải.
 * Xuất Excel: bản cũ gọi /disc/autoExcel/exportLOtImportExcel?SQL_SEQMEAN=40 (chưa port) - bản
 * Angular xuất phía client (.xlsx) đúng các cột đang hiển thị.
 */
@Component({
  selector: 'app-resume-list',
  standalone: true,
  imports: [
    QuickFilterComponent,
    CommonModule,
    FormsModule,
    NzButtonModule,
    NzDatePickerModule,
    NzIconModule,
    NzInputModule,
    NzModalModule,
    NzSelectModule,
    NzTableModule,
  ],
  templateUrl: './resume-list.component.html',
  styleUrl: './resume-list.component.scss',
})
export class ResumeListComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;

  private readonly service = inject(ResumeListService);
  private readonly codeService = inject(RecruitCodeService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  protected readonly i18n = inject(I18nService);

  // ── Tìm kiếm ──
  protected readonly filterStartDate = signal<Date | null>(null);
  protected readonly filterEndDate = signal<Date | null>(null);
  protected readonly filterRegisterType = signal<string | null>(null);
  protected readonly filterActivity = signal<string | null>(null);

  protected readonly registerTypeOptions = signal<SyCodeOption[]>([]);
  protected readonly rows = signal<ResumeRow[]>([]);

  /** Lọc nhanh trên dữ liệu đã tải. */
  protected readonly quickFilter = signal('');
  protected readonly filteredRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);

  // ── Form chi tiết (viewAddResumeInfo.jsp) ──
  protected readonly selectedSeq = signal<string | null>(null);
  protected readonly formRegisterCode = signal('');
  protected readonly formRegisterInfo = signal('');
  protected readonly formRegisterType = signal<string | null>(null);
  protected readonly formRegisterDate = signal<Date | null>(null);
  protected readonly formActivity = signal<string | null>(null);
  protected readonly formActivityName = signal('');
  protected readonly formRemark = signal('');

  protected readonly isCompleted = computed(() => this.formActivity() === ACTIVITY_COMPLETED);

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    try {
      this.registerTypeOptions.set(await this.codeService.getCodeList(REGISTER_TYPE_PARENT));
    } catch {
      // bỏ qua - danh sách tùy chọn trống không chặn chức năng chính
    }
    await this.search();
  }

  protected codeLabel(opt: SyCodeOption): string {
    return opt.codeName || opt.nameVi || opt.codeNo;
  }

  async search(): Promise<void> {
    this.loading.set(true);
    try {
      const list = await this.service.getList({
        startDate: formatDdMmYyyy(this.filterStartDate()),
        endDate: formatDdMmYyyy(this.filterEndDate()),
        registerType: this.filterRegisterType(),
        activity: this.filterActivity(),
      });
      this.rows.set(list || []);
      // Giống bản cũ: mở sẵn dòng đầu tiên ở form bên phải (giữ dòng đang chọn nếu còn).
      const keep = this.rows().find((r) => r.seq === this.selectedSeq());
      const first = keep ?? this.rows()[0];
      if (first) this.selectRow(first);
      else this.newRecord();
    } catch {
      this.rows.set([]);
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.loading.set(false);
    }
  }

  selectRow(row: ResumeRow): void {
    this.selectedSeq.set(row.seq ?? null);
    this.formRegisterCode.set(row.registerCode ?? '');
    this.formRegisterInfo.set(row.registerInfo ?? '');
    this.formRegisterType.set(row.registerType ?? null);
    this.formRegisterDate.set(parseDdMmYyyy(row.registerDate));
    this.formActivity.set(row.activity ?? null);
    this.formActivityName.set(row.activityName ?? '');
    this.formRemark.set(row.remark ?? '');
  }

  /** Nút "Thêm" - bản cũ mở viewAddResumeInfo?SEQ=0 (form trống). */
  newRecord(): void {
    this.selectedSeq.set(null);
    this.formRegisterCode.set('');
    this.formRegisterInfo.set('');
    this.formRegisterType.set(null);
    this.formRegisterDate.set(null);
    this.formActivity.set(null);
    this.formActivityName.set('');
    this.formRemark.set('');
  }

  save(): void {
    if (this.isCompleted()) {
      this.message.info(this.i18n.t('hrm.empinfo.ORDER_CONFIRMED_CONNOT_UPDATE.Z', 'Đã xác nhận quyết định, không thể sửa'));
      return;
    }
    const registerDate = formatDdMmYyyy(this.formRegisterDate());
    if (!registerDate) {
      this.message.warning(
        this.i18n.t('display.emp.ben.effectivedate', 'Ngày hiệu lực') + ': ' + this.i18n.t('common.required', 'Bắt buộc nhập'),
      );
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('ess.message.confirm_sava', 'Đồng ý lưu không?'),
      nzOnOk: async () => {
        this.saving.set(true);
        try {
          const res = await this.service.save({
            seq: this.selectedSeq(),
            registerType: this.formRegisterType(),
            registerDate,
            remark: this.formRemark(),
          });
          if (this.showResult(res, 'alert.message.add_success', 'Thêm thành công!', 'alert.message.add_fail', 'Lưu thất bại!')) {
            await this.search();
          }
        } catch (e) {
          this.showHttpError(e, 'alert.message.add_fail', 'Lưu thất bại!');
        } finally {
          this.saving.set(false);
        }
      },
    });
  }

  delete(): void {
    const seq = this.selectedSeq();
    if (!seq) {
      this.message.warning(this.i18n.t('hrm.alert.empinfo.Choice_Perform_operation', 'Xin chọn thao tác cần thực hiện'));
      return;
    }
    if (this.isCompleted()) {
      this.message.info(this.i18n.t('hrm.empinfo.ORDER_CONFIRMED_CONNOT_DELETE.Z', 'Đã xác nhận quyết định, không thể xóa'));
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('hrm.alert.empinfo.Sure.delete', 'Đồng ý Xóa không?'),
      nzOkDanger: true,
      nzOnOk: async () => {
        try {
          const res = await this.service.delete(seq);
          if (this.showResult(res, 'alert.message.delete_success', 'Xóa thành công!', 'alert.message.delete_fail', 'Xóa thất bại!')) {
            this.selectedSeq.set(null);
            await this.search();
          }
        } catch (e) {
          this.showHttpError(e, 'alert.message.delete_fail', 'Xóa thất bại!');
        }
      },
    });
  }

  exportExcel(): void {
    const rows = this.rows();
    if (!rows.length) {
      this.message.warning(this.i18n.t('common.noData', 'Không có dữ liệu'));
      return;
    }
    const header = [
      'No.',
      this.i18n.t('hrm.empinfo.AUTOMATIC_PROCESSINF_CODE.Z', 'Mã tự động xử lý'),
      this.i18n.t('hrm.empinfo.REGISTRATION_DATE', 'Ngày đăng ký'),
      this.i18n.t('hr.assignment.type', 'Quyết định'),
      this.i18n.t('display.emp.ben.effectivedate', 'Ngày hiệu lực'),
      this.i18n.t('ar.viewcycle.title.zhuangtai', 'Trạng thái'),
      this.i18n.t('hrm.empinfo.ORDER_OUTLINE.Z', 'Tổng hợp quyết định'),
    ];
    const data = rows.map((r, i) => [
      i + 1,
      r.registerCode ?? '',
      r.registerInfo ?? '',
      r.registerTypeName ?? '',
      r.registerDate ?? '',
      r.activityName ?? '',
      r.remark ?? '',
    ]);
    const ws = XLSX.utils.aoa_to_sheet([header, ...data]);
    ws['!cols'] = [{ wch: 6 }, { wch: 18 }, { wch: 14 }, { wch: 24 }, { wch: 14 }, { wch: 18 }, { wch: 50 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Resume');
    XLSX.writeFile(wb, `ResumeList_${formatDdMmYyyy(new Date()).replace(/\//g, '')}.xlsx`);
  }

  private showResult(res: ResumeActionResponse, okKey: string, okFallback: string, failKey: string, failFallback: string): boolean {
    if (res?.success) {
      this.message.success(this.i18n.t(res.messageKey || okKey, okFallback));
      return true;
    }
    this.message.error(this.i18n.t(res?.messageKey || failKey, res?.message || failFallback));
    return false;
  }

  private showHttpError(e: unknown, key: string, fallback: string): void {
    const body = e instanceof HttpErrorResponse ? (e.error as ResumeActionResponse | null) : null;
    this.message.error(body?.messageKey ? this.i18n.t(body.messageKey, body.message || fallback) : this.i18n.t(key, fallback));
  }
}
