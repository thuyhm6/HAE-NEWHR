import { ChangeDetectionStrategy, Component, inject, input, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzInputModule } from 'ng-zorro-antd/input';

import { I18nService } from '../../i18n/i18n.service';

/**
 * Ô "Lọc nhanh" dùng chung cho mọi màn hình danh sách (cùng kiểu dpim-quick-filter).
 * Chỉ lọc trên dữ liệu đã tải về, không gọi lại API. Cách dùng:
 *   TS  : quickFilter = signal('');  filteredRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));
 *   HTML: <app-quick-filter inputId="xxx-quick-filter" [(value)]="quickFilter" />  +  [nzData]="filteredRows()"
 * Bảng phân trang phía server: đặt thêm `currentPageOnly` để báo người dùng chỉ lọc trong trang đang xem.
 */
@Component({
  selector: 'app-quick-filter',
  standalone: true,
  imports: [FormsModule, NzInputModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'app-quick-filter' },
  template: `
    <input
      nz-input
      autocomplete="off"
      [id]="inputId()"
      [placeholder]="i18n.t('ess.message.rapid_screening', 'Lọc nhanh')"
      [title]="currentPageOnly() ? i18n.t('common.quickFilter.currentPage', 'Chỉ lọc trong trang đang hiển thị') : ''"
      [ngModel]="value()"
      (ngModelChange)="value.set($event ?? '')"
      [ngModelOptions]="{ standalone: true }"
      (keydown.enter)="$event.preventDefault()"
    />
  `,
  styles: `
    :host {
      display: inline-block;
      margin-left: auto;
    }
  `,
})
export class QuickFilterComponent {
  protected readonly i18n = inject(I18nService);

  readonly inputId = input.required<string>();
  readonly value = model('');
  readonly currentPageOnly = input(false, { transform: (v: boolean | '') => v === '' || v });
}
