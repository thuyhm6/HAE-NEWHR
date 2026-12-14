import { CommonModule } from '@angular/common';
import { Component, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTagModule } from 'ng-zorro-antd/tag';

import { TABLE_PAGE_SIZE_OPTIONS } from '../../../core/config/table-pagination.config';
import { I18nService } from '../../../i18n/i18n.service';
import { ApplyDetailModalComponent } from '../../../shared/apply-detail-modal/apply-detail-modal.component';
import { ApplyDetailVariant } from '../../../shared/apply-detail-modal/apply-detail-modal.service';
import { EssPersonalHeadComponent } from '../../../shared/ess-personal-head/ess-personal-head.component';
import {
  firstDayOfMonth,
  lastDayOfMonth,
  oracleNumber,
  quickFilterRows,
  sortByDate,
  sortByNumber,
  sortByText,
} from '../../../shared/ess-list-utils';
import {
  AFFIRM_FLAG_PARENT_CODE,
  CANCELABLE_AFFIRM_FLAGS,
  MyOtApplyListService,
  MyOtApplyRow,
  OT_TYPE_PARENT_CODE,
  SyCodeOption,
} from './my-ot-apply-list.service';

/**
 * Danh sách đơn xin tăng ca của chính NV - port ess/infoApply/viewPOtApplyInfoList.jsp (tăng ca thường)
 * và viewSSTOtApplyInfoList.jsp (tăng ca vượt) của Hanwha_HAE; 2 JSP trùng lặp, route data chọn
 * `apiBase` / `detailVariant` / `applyRoute` / `applyLabelKey`.
 * Chức năng như bản cũ: header cá nhân, lọc Loại tăng ca + Trạng thái duyệt + Thời gian (mặc định tháng
 * hiện tại, tự tra cứu khi mở), Hủy bỏ hàng loạt (chỉ đơn 14014306/07/08 và chưa khóa), nút Xin tăng ca,
 * bấm loại tăng ca để xem chi tiết duyệt, cột Trạng thái khóa (AR_GET_OT_CLASH -1/-2).
 */
@Component({
  selector: 'app-my-ot-apply-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ApplyDetailModalComponent,
    EssPersonalHeadComponent,
    NzButtonModule,
    NzCardModule,
    NzCheckboxModule,
    NzDatePickerModule,
    NzFormModule,
    NzIconModule,
    NzInputModule,
    NzModalModule,
    NzSelectModule,
    NzTableModule,
    NzTagModule,
  ],
  templateUrl: './my-ot-apply-list.component.html',
  styleUrl: './my-ot-apply-list.component.scss',
})
export class MyOtApplyListComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;

  @ViewChild('detailModal') detailModal!: ApplyDetailModalComponent;

  private readonly service = inject(MyOtApplyListService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected readonly i18n = inject(I18nService);

  private readonly apiBase: string = this.route.snapshot.data['apiBase'];
  private readonly applyRoute: string = this.route.snapshot.data['applyRoute'];
  protected readonly detailVariant: ApplyDetailVariant = this.route.snapshot.data['detailVariant'] ?? 'ot';
  protected readonly applyLabelKey: string = this.route.snapshot.data['applyLabelKey'] ?? 'ess.infoApply.title.overtimeApply';

  protected readonly otTypeCode = signal<string | null>(null);
  protected readonly affirmFlag = signal<string | null>(null);
  protected readonly fromDate = signal<Date | null>(firstDayOfMonth());
  protected readonly toDate = signal<Date | null>(lastDayOfMonth());
  protected readonly quickFilter = signal('');

  protected readonly otTypeOptions = signal<SyCodeOption[]>([]);
  protected readonly affirmFlagOptions = signal<SyCodeOption[]>([]);

  protected readonly loading = signal(false);
  protected readonly cancelling = signal(false);
  protected readonly rows = signal<MyOtApplyRow[]>([]);
  protected readonly filteredRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));
  protected readonly checkedApplyNos = signal<Set<string>>(new Set());
  protected readonly cancelableRows = computed(() => this.filteredRows().filter((r) => this.isCancelable(r)));
  protected readonly allChecked = computed(() => {
    const list = this.cancelableRows();
    return list.length > 0 && list.every((r) => this.checkedApplyNos().has(r.applyNo ?? ''));
  });
  protected readonly indeterminate = computed(() => !this.allChecked() && this.checkedApplyNos().size > 0);

  protected readonly sortText = (k: keyof MyOtApplyRow) => sortByText<MyOtApplyRow>(k);
  protected readonly sortDate = (k: keyof MyOtApplyRow) => sortByDate<MyOtApplyRow>(k);
  protected readonly sortNumber = (k: keyof MyOtApplyRow) => sortByNumber<MyOtApplyRow>(k);
  protected readonly num = oracleNumber;

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    Promise.all([this.service.getCodeList(OT_TYPE_PARENT_CODE), this.service.getCodeList(AFFIRM_FLAG_PARENT_CODE)])
      .then(([otTypes, flags]) => {
        this.otTypeOptions.set(otTypes ?? []);
        this.affirmFlagOptions.set(flags ?? []);
      })
      .catch(() => undefined);
    await this.search();
  }

  codeLabel(opt: SyCodeOption): string {
    return opt.codeName || opt.nameVi || opt.codeNo;
  }

  /** JSP: checkbox chỉ hiện với đơn 14014306/14014307/14014308 */
  isCancelable(row: MyOtApplyRow): boolean {
    return CANCELABLE_AFFIRM_FLAGS.includes(String(row.affirmFlag));
  }

  isLocked(row: MyOtApplyRow): boolean {
    return row.arFlag === '-1' || row.arFlag === '-2';
  }

  isChecked(row: MyOtApplyRow): boolean {
    return !!row.applyNo && this.checkedApplyNos().has(row.applyNo);
  }

  toggleRow(row: MyOtApplyRow, checked: boolean): void {
    if (!row.applyNo) return;
    const set = new Set(this.checkedApplyNos());
    if (checked) set.add(row.applyNo);
    else set.delete(row.applyNo);
    this.checkedApplyNos.set(set);
  }

  toggleAll(checked: boolean): void {
    this.checkedApplyNos.set(checked ? new Set(this.cancelableRows().map((r) => r.applyNo ?? '').filter(Boolean)) : new Set());
  }

  async search(): Promise<void> {
    this.loading.set(true);
    try {
      const list = await this.service.getList(this.apiBase, {
        otTypeCode: this.otTypeCode() ?? undefined,
        affirmFlag: this.affirmFlag() ?? undefined,
        fromDate: this.toIso(this.fromDate()),
        toDate: this.toIso(this.toDate()),
      });
      this.rows.set(list ?? []);
      this.checkedApplyNos.set(new Set());
    } catch {
      this.rows.set([]);
      this.message.error(this.i18n.t('hem.alert.empinfo.not_find_relevant_data', 'Không tìm thấy dữ liệu!'));
    } finally {
      this.loading.set(false);
    }
  }

  openDetail(row: MyOtApplyRow): void {
    this.detailModal.open(row.applyNo, row.otTypeCode, null);
  }

  goApply(): void {
    this.router.navigateByUrl(this.applyRoute);
  }

  /** delPOtApplyCallback / delOtOverApplyCallback (JSP cũ) */
  cancelSelected(): void {
    const selected = this.rows().filter((r) => this.isChecked(r));
    if (!selected.length) {
      this.message.error(
        this.i18n.t('alert.message.ess.affirmApply.chooseApplyRecordFirstForBatch', 'Lựa chọn danh sách đăng ký sau đó thực hiện hàng loạt!'),
      );
      return;
    }
    if (selected.some((r) => this.isLocked(r))) {
      this.message.info(this.i18n.t('ar.viewApplyAttenanceManagentInfoList.BAOHANKAOQINGUANBIDESHIJIAN.b', 'Bao gồm thời gian chốt công'));
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('ar.viewApplyAttenanceManagentInfoList.QUEDINGPILIANGQUXIAOMA.b', 'Đồng ý hủy bỏ không?'),
      nzOnOk: () => this.doCancel(selected.map((r) => r.applyNo as string)),
    });
  }

  private async doCancel(applyNos: string[]): Promise<void> {
    this.cancelling.set(true);
    try {
      const res = await this.service.cancel(this.apiBase, applyNos);
      if (res.success) {
        this.message.success(this.i18n.t(res.messageKey || 'alert.message.JIABANQUXIAOCHENGGONG.b', 'Hủy bỏ tăng ca thành công'));
        await this.search();
      } else {
        this.message.error(this.i18n.t(res.messageKey || 'alert.message.JIABANQUXIAOSHIBAI.b', res.error || 'Hủy bỏ tăng ca thất bại'));
      }
    } catch {
      this.message.error(this.i18n.t('alert.message.JIABANQUXIAOSHIBAI.b', 'Hủy bỏ tăng ca thất bại'));
    } finally {
      this.cancelling.set(false);
    }
  }

  private toIso(d: Date | null): string | undefined {
    if (!d) return undefined;
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }
}
