import { Component, inject } from '@angular/core';

import { I18nService } from '../i18n/i18n.service';

/** Các cấp phòng ban hiển thị trên biểu đồ (HR_DEPARTMENT.DEPT_LEVEL). */
export const DEPT_CHART_LEVELS = [
  { level: 1, color: '#257de0' },
  { level: 2, color: '#00b894' },
  { level: 3, color: '#f47230' },
];

/** Màu thanh biểu đồ theo cấp phòng ban. */
export function deptLevelColor(level: number | null | undefined): string {
  return DEPT_CHART_LEVELS.find((l) => l.level === level)?.color ?? DEPT_CHART_LEVELS[0].color;
}

/** Thêm dấu "›" trước tên phòng ban cấp 2 / 3 để thấy quan hệ cha - con (dữ liệu đã sắp theo cây phòng ban). */
export function deptLevelLabel(label: string, level: number | null | undefined): string {
  const depth = Math.max(0, (level ?? 1) - 1);
  return depth ? `${'›'.repeat(depth)} ${label}` : label;
}

/** Chú thích màu theo cấp phòng ban cho biểu đồ nhân sự theo phòng ban. */
@Component({
  selector: 'app-dept-level-legend',
  template: `
    @for (l of levels; track l.level) {
      <span class="dll-item"><i class="dll-dot" [style.background]="l.color"></i>{{ i18n.t('common.deptLevelShort', 'Cấp') }} {{ l.level }}</span>
    }
  `,
  styles: `
    :host {
      display: inline-flex;
      gap: 12px;
      font-size: 12px;
      font-weight: 400;
    }
    .dll-item {
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    .dll-dot {
      width: 10px;
      height: 10px;
      border-radius: 2px;
    }
  `,
})
export class DeptLevelLegendComponent {
  protected readonly i18n = inject(I18nService);
  protected readonly levels = DEPT_CHART_LEVELS;
}
