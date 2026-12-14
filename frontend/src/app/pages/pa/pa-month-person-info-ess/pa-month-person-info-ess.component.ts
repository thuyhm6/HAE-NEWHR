import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzSpinModule } from 'ng-zorro-antd/spin';

import { I18nService } from '../../../i18n/i18n.service';
import { PayStubSheetComponent } from '../../../shared/pay-stub-sheet/pay-stub-sheet.component';
import { PayStubSheetData } from '../../../shared/pay-stub-sheet/pay-stub-sheet.model';
import { printPayStubSheets } from '../../../shared/pay-stub-sheet/pay-stub-sheet.styles';
import { PaMonthPersonInfoEssService, PaSelfScheduleOption } from './pa-month-person-info-ess.service';

const NOT_OPEN_KEY = 'liang.pa.salary.title.salary_NotDispark';

/**
 * Phiếu lương cá nhân (/pa/salary/viewPaMonthPersonInfoEssList) - port
 * viewPaMonthPersonInfoEssList.jsp dự án cũ. Chọn kỳ lương (tự tải khi đổi
 * lựa chọn như onchange="getSalaryDispark()" cũ); kỳ chưa mở -> báo
 * "Tiền lương chưa mở" (server cũng kiểm tra lại).
 */
@Component({
  selector: 'app-pa-month-person-info-ess',
  standalone: true,
  imports: [CommonModule, FormsModule, NzButtonModule, NzIconModule, NzSelectModule, NzSpinModule, PayStubSheetComponent],
  templateUrl: './pa-month-person-info-ess.component.html',
  styleUrl: './pa-month-person-info-ess.component.scss',
})
export class PaMonthPersonInfoEssComponent implements OnInit {
  private readonly service = inject(PaMonthPersonInfoEssService);
  private readonly message = inject(NzMessageService);
  protected readonly i18n = inject(I18nService);

  protected readonly scheduleOptions = signal<PaSelfScheduleOption[]>([]);
  protected readonly selectedScheduleNo = signal<string | null>(null);

  protected readonly loading = signal(false);
  protected readonly searched = signal(false);
  protected readonly stubs = signal<PayStubSheetData[]>([]);

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    try {
      const list = await this.service.getScheduleList(this.i18n.lang() || 'vi');
      this.scheduleOptions.set(list);
      if (list.length) this.selectedScheduleNo.set(list[0].payScheduleNo ?? null);
    } catch {
      this.message.warning(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    }
  }

  /** Giống option JSP cũ: "SALARY_DISTIN--PAY_DATE". */
  protected scheduleLabel(opt: PaSelfScheduleOption): string {
    return `${opt.salaryDistin ?? ''}--${opt.payDate ?? ''}`;
  }

  protected onScheduleChange(value: string | null): void {
    this.selectedScheduleNo.set(value);
    void this.search();
  }

  async search(): Promise<void> {
    const payScheduleNo = this.selectedScheduleNo();
    if (!payScheduleNo) {
      this.message.warning(this.i18n.t('pa.monthPersonInfo.msgSelectSchedule', 'Vui lòng chọn kế hoạch trả lương!'));
      return;
    }
    const opt = this.scheduleOptions().find((o) => o.payScheduleNo === payScheduleNo);
    if (opt?.paOpenFlag !== '1') {
      this.stubs.set([]);
      this.searched.set(false);
      this.message.info(this.i18n.t(NOT_OPEN_KEY, 'Tiền lương chưa mở'));
      return;
    }
    this.loading.set(true);
    this.searched.set(true);
    try {
      const list = await this.service.loadSelfPayStub(payScheduleNo, this.i18n.lang() || 'vi');
      this.stubs.set(list.filter((s) => !!s.payDateText));
    } catch (err) {
      this.stubs.set([]);
      const key = (err as HttpErrorResponse)?.error?.messageKey as string | undefined;
      if (key) {
        this.message.info(this.i18n.t(key, (err as HttpErrorResponse).error?.message ?? ''));
      } else {
        this.message.error(this.i18n.t('common.error', 'Lỗi'));
      }
    } finally {
      this.loading.set(false);
    }
  }

  print(): void {
    if (!this.stubs().length) {
      this.message.warning(this.i18n.t('pa.monthPersonInfo.noData', 'Không có dữ liệu'));
      return;
    }
    printPayStubSheets('vpmpi-print-area');
  }
}
