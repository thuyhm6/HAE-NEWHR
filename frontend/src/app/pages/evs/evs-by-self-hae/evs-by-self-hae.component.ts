import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';

import { I18nService } from '../../../i18n/i18n.service';
import { EvsCommonService } from '../shared/evs-common.service';
import { EvsBySelfHaeService, EvsSelfHaeInfo, EvsSelfHaeItem, EvsResumeOption } from './evs-by-self-hae.service';

/** ACTIVITY của EVS_OBJECT cho phép tự đánh giá (bản cũ: 14015356). */
const EDITABLE_ACTIVITY = '14015356';

/** Dòng mục tiêu đang tự đánh giá (Comment + Bản thân(%) sửa được). */
interface SelfRow {
  seq: string;
  itemName: string;
  itemContent: string;
  itemScore: number;
  evsScore: number | null;
  itemComment: string;
}

/**
 * Đánh giá bản thân HAE (viewEvsBySelfHTSV) - port viewEvsBySelfHTSV.jsp: 2 bảng Mục tiêu chiến
 * lược / vận hành (Hạng mục, Nội dung công việc, Comment, Tỷ trọng, Bản thân %), Phần 2 Thành tích /
 * Hạn chế; Lưu tạm thời (FLAG=0) / Thực hiện (FLAG=1). EVS_POINT/EVS_GRADE do backend tính lại.
 */
@Component({
  selector: 'app-evs-by-self-hae',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NzButtonModule,
    NzIconModule,
    NzInputModule,
    NzInputNumberModule,
    NzModalModule,
    NzSelectModule,
    NzTableModule,
  ],
  templateUrl: './evs-by-self-hae.component.html',
  styleUrl: './evs-by-self-hae.component.scss',
})
export class EvsBySelfHaeComponent implements OnInit {
  private readonly service = inject(EvsBySelfHaeService);
  private readonly common = inject(EvsCommonService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  private readonly route = inject(ActivatedRoute);
  protected readonly i18n = inject(I18nService);

  private evsType = '';

  protected readonly hasAnyResume = signal(true);
  protected readonly resumeOptions = signal<EvsResumeOption[]>([]);
  protected readonly searchResumeSeq = signal<string | null>(null);

  protected readonly info = signal<EvsSelfHaeInfo | null>(null);
  protected readonly strategicRows = signal<SelfRow[]>([]);
  protected readonly operationRows = signal<SelfRow[]>([]);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);

  protected readonly editable = computed(() => this.info()?.activity === EDITABLE_ACTIVITY);

  /** Thành tích (AFFIRM_CONTENT) / Hạn chế (AFFIRM_CONTENT2) của bản thân. */
  protected readonly achiev0 = signal('');
  protected readonly limit0 = signal('');

  protected readonly strategicWeight = computed(() => this.weightTotal(this.strategicRows()));
  protected readonly operationWeight = computed(() => this.weightTotal(this.operationRows()));
  protected readonly strategicScore = computed(() => this.scoreTotal(this.strategicRows()));
  protected readonly operationScore = computed(() => this.scoreTotal(this.operationRows()));

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    this.evsType = this.route.snapshot.queryParamMap.get('evsType') || '';
    try {
      const resumeList = await this.service.getResumeOptions(this.evsType);
      if (!resumeList.length) {
        this.hasAnyResume.set(false);
        return;
      }
      this.resumeOptions.set(resumeList);
      this.searchResumeSeq.set(this.common.pickResumeSeq(resumeList));
      await this.search();
    } catch {
      this.hasAnyResume.set(false);
    }
  }

  private weightTotal(rows: SelfRow[]): number {
    return Math.round(rows.reduce((acc, r) => acc + (r.itemScore || 0), 0) * 100) / 100;
  }

  /** Σ(tỷ trọng × điểm bản thân) / 100, làm tròn 1 chữ số như sumObjectTargetScore bản cũ. */
  private scoreTotal(rows: SelfRow[]): number {
    const total = rows.reduce((acc, r) => acc + (r.itemScore || 0) * (Number(r.evsScore) || 0), 0);
    return Math.round(total / 10) / 10;
  }

  private toRow(item: EvsSelfHaeItem): SelfRow {
    return {
      seq: item.seq ?? '',
      itemName: item.itemName ?? '',
      itemContent: item.itemContent ?? '',
      itemScore: Number(item.itemScore) || 0,
      evsScore: item.evsScore != null && item.evsScore !== '' ? Number(item.evsScore) : 0,
      itemComment: item.itemComment ?? '',
    };
  }

  onResumeChange(seq: string | null): void {
    this.searchResumeSeq.set(seq);
    this.common.rememberResumeSeq(seq);
    this.search();
  }

  updateRow(section: 'strategic' | 'operation', index: number, patch: Partial<SelfRow>): void {
    const sig = section === 'strategic' ? this.strategicRows : this.operationRows;
    const rows = [...sig()];
    rows[index] = { ...rows[index], ...patch };
    sig.set(rows);
  }

  async search(): Promise<void> {
    const resumeSeq = this.searchResumeSeq();
    if (!resumeSeq) {
      this.message.warning(this.i18n.t('evs.viewEvsBySelfHAE.msg.selectEvalFirst', 'Vui lòng chọn tên đánh giá trước.'));
      return;
    }
    this.loading.set(true);
    try {
      const data = await this.service.getObjectInfo(resumeSeq, this.evsType);
      if (!data?.seq) {
        this.info.set(null);
        this.strategicRows.set([]);
        this.operationRows.set([]);
        this.message.warning(this.i18n.t('evs.viewEvsBySelfHAE.msg.noData', 'Không tìm thấy thông tin đánh giá.'));
        return;
      }
      this.info.set(data);
      this.achiev0.set(data.affirmC1L0 ?? '');
      this.limit0.set(data.affirmC2L0 ?? '');
      const items = await this.service.getItemList(data.seq);
      this.strategicRows.set(items.filter((i) => String(i.itemType) === '1').map((i) => this.toRow(i)));
      this.operationRows.set(items.filter((i) => String(i.itemType) !== '1').map((i) => this.toRow(i)));
    } catch {
      this.info.set(null);
      this.strategicRows.set([]);
      this.operationRows.set([]);
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.loading.set(false);
    }
  }

  protected period(): string {
    const d = this.info();
    if (!d) return '';
    return (d.evsStartDate || '') + (d.evsEndDate ? '~' + d.evsEndDate : '');
  }

  /** saveEvsBySelf(flag) bản cũ. */
  save(flag: '0' | '1'): void {
    const evsObjectSeq = this.info()?.seq;
    if (!evsObjectSeq) return;
    const all = [...this.strategicRows(), ...this.operationRows()];
    // Các ô Comment / Bản thân(%) / Thành tích / Hạn chế có class "required" ở form bản cũ.
    if (all.some((r) => !r.itemComment.trim() || r.evsScore == null) || !this.achiev0().trim() || !this.limit0().trim()) {
      this.message.warning(this.i18n.t('evs.viewEvsBySelfHAE.msg.required', 'Vui lòng nhập đầy đủ Comment, điểm Bản thân (%), Thành tích và Hạn chế.'));
      return;
    }
    if (all.some((r) => (r.evsScore ?? 0) < 0 || (r.evsScore ?? 0) > 100)) {
      this.message.warning(this.i18n.t('evs.viewEvsBySelf.FENSHUBIXUZAI.a', 'Điểm số phải từ 0~100'));
      return;
    }
    if (this.strategicScore() > this.strategicWeight() || this.operationScore() > this.operationWeight()) {
      this.message.warning(this.i18n.t('evs.viewEvsBySelf.FENSHUBIXUZAI.a', 'Điểm số phải từ 0~100'));
      return;
    }
    const action = flag === '1'
      ? this.i18n.t('evs.viewConfirmTargetInfoAbility.SHIXING.a', 'Thực hiện')
      : this.i18n.t('evs.viewAffirmTarget1.LINGSHIBAOCUN.a', 'Lưu tạm thời');
    this.modal.confirm({
      nzTitle: `${this.i18n.t('ess.viewMonthDetailConfirmList.QUEDINGYAO.a', 'Bạn có chắc muốn')} ${action} ${this.i18n.t('ess.viewMonthDetailConfirmList.MAO.a', '?')}`,
      nzOnOk: async () => {
        this.saving.set(true);
        try {
          const res = await this.service.save({
            evsObjectSeq,
            flag,
            affirmContent1: this.achiev0(),
            affirmContent2: this.limit0(),
            items: all.filter((r) => r.seq).map((r) => ({
              seq: r.seq,
              evsScore: String(r.evsScore ?? 0),
              itemComment: r.itemComment,
            })),
          });
          if (res.success) {
            this.message.success(this.i18n.t('pa.salary.canShu.caozuo_success', 'Thao tác thành công!'));
            await this.search();
          } else {
            this.message.error(res.message || this.i18n.t('pa.salary.canShu.caozuo_fail', 'Thao tác thất bại!'));
          }
        } catch {
          this.message.error(this.i18n.t('pa.salary.canShu.caozuo_fail', 'Thao tác thất bại!'));
        } finally {
          this.saving.set(false);
        }
      },
    });
  }
}
