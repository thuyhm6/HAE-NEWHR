import { Component, ViewEncapsulation, computed, inject, input } from '@angular/core';

import { I18nService } from '../../../../i18n/i18n.service';
import { HaeCard } from './hae-card-info-list.service';
import { HAE_CARD_SHEET_CSS } from './hae-card-sheet.styles';

/** Số dòng cố định mỗi mục (JSP cũ / HaeCardMapper.xml giới hạn ROWNUM tương ứng) - thiếu thì đệm dòng trống. */
const ROWS = {
  educations: 3,
  workExperiences: 3,
  families: 5,
  evaluations: 5,
  certifications: 4,
  trainings: 4,
  rewards: 3,
  disciplines: 3,
  appointments: 10,
} as const;

/** Đệm danh sách tới đủ `size` dòng (dòng trống = undefined) để thẻ luôn có cùng bố cục. */
function pad<T>(list: T[] | undefined, size: number): (T | undefined)[] {
  const rows: (T | undefined)[] = [...(list ?? [])];
  while (rows.length < size) rows.push(undefined);
  return rows;
}

/** Chuẩn hóa đường dẫn ảnh (cùng logic resolvePhotoUrl ở manage-emp-position-info-list). */
function resolvePhotoUrl(photoPath?: string): string | null {
  const normalized = (photoPath ?? '').trim();
  if (!normalized) return null;
  if (/^(https?:)?\/\//i.test(normalized) || normalized.startsWith('data:')) return normalized;
  return normalized.startsWith('/') ? normalized : '/' + normalized.replace(/^\/+/, '');
}

/**
 * Một Thẻ nhân sự HAE - port bố cục từ hrm/empinfo/viewHAECardInfoList.jsp (dự án Hanwha_HAE cũ).
 * Nhãn trên thẻ ở bản cũ cố định tiếng Anh, nên các key hcv.card.* có giá trị tiếng Anh ở mọi ngôn ngữ
 * (fallback cũng là tiếng Anh thay vì tiếng Việt - có chủ đích để giữ đúng mẫu thẻ cũ).
 * ViewEncapsulation.None để CSS (HAE_CARD_SHEET_CSS) dùng lại y nguyên trong cửa sổ in.
 */
@Component({
  selector: 'app-hae-card-sheet',
  standalone: true,
  templateUrl: './hae-card-sheet.component.html',
  styles: [HAE_CARD_SHEET_CSS],
  encapsulation: ViewEncapsulation.None,
})
export class HaeCardSheetComponent {
  protected readonly i18n = inject(I18nService);

  readonly card = input.required<HaeCard>();

  protected readonly base = computed(() => this.card().base ?? {});
  protected readonly photoUrl = computed(() => resolvePhotoUrl(this.base().photoPath));
  protected readonly educations = computed(() => pad(this.card().educations, ROWS.educations));
  protected readonly workExperiences = computed(() => pad(this.card().workExperiences, ROWS.workExperiences));
  protected readonly families = computed(() => pad(this.card().families, ROWS.families));
  protected readonly evaluations = computed(() => pad(this.card().evaluations, ROWS.evaluations));
  protected readonly certifications = computed(() => pad(this.card().certifications, ROWS.certifications));
  protected readonly trainings = computed(() => pad(this.card().trainings, ROWS.trainings));
  protected readonly rewards = computed(() => pad(this.card().rewards, ROWS.rewards));
  protected readonly disciplines = computed(() => pad(this.card().disciplines, ROWS.disciplines));
  protected readonly appointments = computed(() => pad(this.card().appointments, ROWS.appointments));
}
