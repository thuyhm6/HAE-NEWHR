import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzTableModule } from 'ng-zorro-antd/table';

import { TABLE_PAGE_SIZE_OPTIONS } from '../../../core/config/table-pagination.config';
import { I18nService } from '../../../i18n/i18n.service';
import { EssPersonalHeadComponent } from '../../../shared/ess-personal-head/ess-personal-head.component';
import {
  firstDayOfMonth,
  lastDayOfMonth,
  oracleNumber,
  quickFilterRows,
  sortByDate,
  sortByNumber,
  sortByText,
  toDdMmYyyy,
  weekLabel,
} from '../../../shared/ess-list-utils';
import { PersonOtApplyInfoListService, PersonOtRow } from './person-ot-apply-info-list.service';

/**
 * Tra cứu tăng ca cá nhân - port ess/infoApply/viewPersonOtApplyInfoList.jsp
 * (Hanwha_HAE, InfoApplyCtroller#viewPersonOtApplyInfoList): header thông tin cá nhân,
 * lọc Thời gian (mặc định tháng hiện tại) + Thời lượng tăng ca (>=), tự tra cứu khi mở trang.
 * Dùng chung cho ess/infoApply/viewPiciOtAffirmPBatchList.jsp (giao diện y hệt, dữ liệu AR_DETAIL_HAE_OT)
 * qua route data otSource = 'over'.
 */
@Component({
  selector: 'app-person-ot-apply-info-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NzButtonModule,
    NzCardModule,
    NzDatePickerModule,
    NzFormModule,
    NzIconModule,
    NzInputModule,
    NzInputNumberModule,
    NzTableModule,
    EssPersonalHeadComponent,
  ],
  templateUrl: './person-ot-apply-info-list.component.html',
  styleUrl: './person-ot-apply-info-list.component.scss',
})
export class PersonOtApplyInfoListComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;

  private readonly service = inject(PersonOtApplyInfoListService);
  private readonly message = inject(NzMessageService);
  protected readonly i18n = inject(I18nService);
  private readonly source: string | undefined = inject(ActivatedRoute).snapshot.data['otSource'];

  protected readonly startDate = signal<Date | null>(firstDayOfMonth());
  protected readonly endDate = signal<Date | null>(lastDayOfMonth());
  protected readonly minQuantity = signal<number | null>(null);
  protected readonly quickFilter = signal('');

  protected readonly loading = signal(false);
  protected readonly rows = signal<PersonOtRow[]>([]);
  protected readonly filteredRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));
  protected readonly totalHours = computed(() =>
    Math.round(this.filteredRows().reduce((s, r) => s + (Number(r.workHour) || 0), 0) * 100) / 100,
  );

  protected readonly sortText = (k: keyof PersonOtRow) => sortByText<PersonOtRow>(k);
  protected readonly sortDate = (k: keyof PersonOtRow) => sortByDate<PersonOtRow>(k);
  protected readonly sortNumber = (k: keyof PersonOtRow) => sortByNumber<PersonOtRow>(k);
  protected readonly weekLabel = (v?: string) => weekLabel(this.i18n, v);
  protected readonly num = oracleNumber;

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    await this.search();
  }

  async search(): Promise<void> {
    this.loading.set(true);
    try {
      const min = this.minQuantity();
      const list = await this.service.getList({
        startDate: toDdMmYyyy(this.startDate()),
        endDate: toDdMmYyyy(this.endDate()),
        minQuantity: min == null ? undefined : String(min),
        source: this.source,
      });
      this.rows.set(list ?? []);
    } catch {
      this.rows.set([]);
      this.message.error(this.i18n.t('hem.alert.empinfo.not_find_relevant_data', 'Không tìm thấy dữ liệu!'));
    } finally {
      this.loading.set(false);
    }
  }
}
