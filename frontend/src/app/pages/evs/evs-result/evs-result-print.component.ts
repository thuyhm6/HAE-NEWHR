import { Component, ViewEncapsulation, computed, inject, input } from '@angular/core';

import { I18nService } from '../../../i18n/i18n.service';
import { EVS_RESULT_PRINT_CSS } from './evs-result-print.styles';
import { EvsResultPrintInfo, EvsResultPrintItem } from './evs-result.service';

/** Mã cấp cũ A..E hiển thị thành EX..UN như viewConfirmTargetInfoPrint.jsp. */
const GRADE_LABEL: Record<string, string> = { A: 'EX', B: 'VG', C: 'GD', D: 'NI', E: 'UN' };

/**
 * Phiếu đánh giá để tra cứu và in (port viewConfirmTargetInfoPrint.jsp): Thông tin cá nhân,
 * SECTION 1 (mục tiêu chiến lược + vận hành / hạng mục năng lực), SECTION 2 (phân tích thành tích,
 * cấp + nhận xét lần 1/2 tùy trạng thái ACTIVITY được chọn khi in).
 */
@Component({
  selector: 'app-evs-result-print',
  standalone: true,
  encapsulation: ViewEncapsulation.None,
  styles: [EVS_RESULT_PRINT_CSS],
  templateUrl: './evs-result-print.component.html',
})
export class EvsResultPrintComponent {
  protected readonly i18n = inject(I18nService);

  readonly sheets = input<EvsResultPrintInfo[]>([]);
  /** Trạng thái lọc khi in (mặc định 14015359 như bản cũ). */
  readonly activity = input<string>('14015359');

  protected readonly showLevel1 = computed(() => ['14015357', '14015358', '14015359'].includes(this.activity()));
  protected readonly showLevel2 = computed(() => ['14015358', '14015359'].includes(this.activity()));

  protected grade(value?: string): string {
    if (!value) return '';
    return GRADE_LABEL[value] ?? value;
  }

  protected content(item: EvsResultPrintItem): string {
    return (item.itemContent ?? '') + (item.remark ?? '');
  }
}
