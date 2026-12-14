import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTabsModule } from 'ng-zorro-antd/tabs';

import { I18nService } from '../../../i18n/i18n.service';
import { EvsCommonService, EvsResumeOption } from '../shared/evs-common.service';
import { EvsDistributionRatePanelService, EvsGradeColumn, EvsScore } from './evs-distribution-rate-panel.service';

type ScoreKey = 'a' | 'b' | 'c' | 'd' | 'e' | 'n' | 'o';
const SCORE_KEYS: ScoreKey[] = ['a', 'b', 'c', 'd', 'e', 'n', 'o'];

/**
 * Tỷ lệ phân bổ - port viewEvsDistributionRatePanel.jsp + viewEvsDistributionRateInfoList.jsp (tab 0
 * "Tỷ lệ phân bổ cơ bản"; 2 tab còn lại bản cũ để ẩn nên không port).
 * Cột = các cấp đánh giá có IS_INCLUDE = 1 của đợt (EX/VG/GD/NI/UN), 1 dòng tỷ lệ sửa trực tiếp, Tổng tự tính, Lưu.
 */
@Component({
  selector: 'app-evs-distribution-rate-panel',
  standalone: true,
  imports: [FormsModule, NzButtonModule, NzIconModule, NzInputNumberModule, NzModalModule, NzSelectModule, NzTableModule, NzTabsModule],
  templateUrl: './evs-distribution-rate-panel.component.html',
  styleUrl: './evs-distribution-rate-panel.component.scss',
})
export class EvsDistributionRatePanelComponent implements OnInit {
  private readonly service = inject(EvsDistributionRatePanelService);
  private readonly common = inject(EvsCommonService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  private readonly route = inject(ActivatedRoute);
  protected readonly i18n = inject(I18nService);

  protected readonly resumeOptions = signal<EvsResumeOption[]>([]);
  protected readonly resumeSeq = signal<string | null>(null);
  protected readonly grades = signal<EvsGradeColumn[]>([]);
  protected readonly score = signal<EvsScore>({});
  /** Giá trị đang sửa theo cột A..E (N, O). */
  protected readonly values = signal<Record<ScoreKey, number>>({ a: 0, b: 0, c: 0, d: 0, e: 0, n: 0, o: 0 });
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);

  protected readonly total = computed(() => {
    const v = this.values();
    return this.grades().reduce((sum, g) => sum + (v[this.keyOf(g)] ?? 0), 0);
  });

  protected readonly resumeClosed = computed(
    () => this.resumeOptions().find((r) => r.seq === this.resumeSeq())?.activity === '4',
  );

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    const evsType = this.route.snapshot.queryParamMap.get('evsType') || '';
    try {
      const resumes = await this.common.getResumeOptions(evsType);
      this.resumeOptions.set(resumes);
      this.resumeSeq.set(this.common.pickResumeSeq(resumes));
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Không tải được dữ liệu'));
    }
    await this.search();
  }

  protected onResumeChange(seq: string | null): void {
    this.resumeSeq.set(seq);
    this.common.rememberResumeSeq(seq);
    void this.search();
  }

  async search(): Promise<void> {
    const resumeSeq = this.resumeSeq();
    if (!resumeSeq) return;
    this.loading.set(true);
    try {
      const [grades, scores] = await Promise.all([this.service.getGradeList(resumeSeq), this.service.getScoreList(resumeSeq)]);
      this.grades.set(grades.filter((g) => g.isInclude === '1'));
      const first = scores[0] ?? {};
      this.score.set(first);
      const next = {} as Record<ScoreKey, number>;
      SCORE_KEYS.forEach((k) => (next[k] = Number(first[k] ?? 0) || 0));
      this.values.set(next);
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Không tải được dữ liệu'));
    } finally {
      this.loading.set(false);
    }
  }

  /** Tên mã gốc A..E của cấp đánh giá = tên cột trong EVS_SCORE. */
  protected keyOf(g: EvsGradeColumn): ScoreKey {
    return (g.evsGradeOriginal ?? '').toLowerCase() as ScoreKey;
  }

  protected setValue(g: EvsGradeColumn, value: number | null): void {
    const key = this.keyOf(g);
    this.values.update((v) => ({ ...v, [key]: Number(value) || 0 }));
  }

  protected save(): void {
    const resumeSeq = this.resumeSeq();
    if (!resumeSeq) return;
    const v = this.values();
    const current = this.score();
    const payload: EvsScore = {
      ...current,
      resumeSeq,
      scoreType: 'CPNY',
      a: String(v.a),
      b: String(v.b),
      c: String(v.c),
      d: String(v.d),
      e: String(v.e),
      n: String(v.n),
      o: String(v.o),
      sum: String(this.total()),
    };
    this.modal.confirm({
      nzTitle: this.i18n.t('ess.message.confirm_sava', 'Đồng ý lưu không?'),
      nzOnOk: async () => {
        this.saving.set(true);
        try {
          await this.service.save(payload);
          this.message.success(this.i18n.t('alert.message.add_success', 'Lưu thành công!'));
          await this.search();
        } catch {
          this.message.error(this.i18n.t('alert.message.add_fail', 'Lưu thất bại!'));
        } finally {
          this.saving.set(false);
        }
      },
    });
  }
}
