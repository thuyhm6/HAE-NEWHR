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
import { EvsItemSst, EvsPersonalTargetInfo, EvsResumeOption, RegPersonalTargetService } from './reg-personal-target.service';

/** ACTIVITY của EVS_OBJECT cho phép sửa mục tiêu (bản cũ: 14015354 hoặc 14015362). */
const EDITABLE_ACTIVITIES = ['14015362', '14015354'];

type Section = 'strategic' | 'operation';

/** Dòng mục tiêu đang nhập trên màn hình. */
interface TargetRow {
  key: number;
  itemName: string;
  itemContent: string;
  itemScore: number | null;
}

/**
 * Đăng ký mục tiêu cá nhân (viewRegPersonalTarget) - port viewRegPersonalTarget.jsp.
 * Xem ghi chú trong reg-personal-target.service.ts.
 */
@Component({
  selector: 'app-reg-personal-target',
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
  templateUrl: './reg-personal-target.component.html',
  styleUrl: './reg-personal-target.component.scss',
})
export class RegPersonalTargetComponent implements OnInit {
  private readonly service = inject(RegPersonalTargetService);
  private readonly common = inject(EvsCommonService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  private readonly route = inject(ActivatedRoute);
  protected readonly i18n = inject(I18nService);

  private evsType = '';
  private keySeq = 0;

  protected readonly hasAnyResume = signal(true);
  protected readonly resumeOptions = signal<EvsResumeOption[]>([]);
  protected readonly searchResumeSeq = signal<string | null>(null);

  protected readonly info = signal<EvsPersonalTargetInfo | null>(null);
  protected readonly strategicRows = signal<TargetRow[]>([]);
  protected readonly operationRows = signal<TargetRow[]>([]);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);

  protected readonly editable = computed(() => {
    const act = this.info()?.activity;
    return !!act && EDITABLE_ACTIVITIES.includes(String(act));
  });

  protected readonly strategicTotal = computed(() => this.sumScore(this.strategicRows()));
  protected readonly operationTotal = computed(() => this.sumScore(this.operationRows()));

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

  private sumScore(rows: TargetRow[]): number {
    // Bản cũ cộng parseInt từng ô tỷ lệ.
    return rows.reduce((acc, r) => acc + (Math.trunc(Number(r.itemScore)) || 0), 0);
  }

  private toRow(item: EvsItemSst): TargetRow {
    return {
      key: ++this.keySeq,
      itemName: item.itemName ?? '',
      itemContent: item.itemContent ?? '',
      itemScore: item.itemScore != null && item.itemScore !== '' ? Number(item.itemScore) : 0,
    };
  }

  onResumeChange(seq: string | null): void {
    this.searchResumeSeq.set(seq);
    this.common.rememberResumeSeq(seq);
    this.search();
  }

  async search(): Promise<void> {
    const resumeSeq = this.searchResumeSeq();
    if (!resumeSeq) return;
    this.loading.set(true);
    try {
      const data = await this.service.getObjectInfo(resumeSeq, this.evsType);
      if (!data?.seq) {
        this.info.set(null);
        this.strategicRows.set([]);
        this.operationRows.set([]);
        this.message.warning(this.i18n.t('evs.viewRegPersonalTarget.msg.noData', 'Không tìm thấy thông tin. Vui lòng kiểm tra lại đợt đánh giá.'));
        return;
      }
      this.info.set(data);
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

  private rowsOf(section: Section) {
    return section === 'strategic' ? this.strategicRows : this.operationRows;
  }

  /** Thêm dòng mới ngay sau dòng index (index = -1: chèn lên đầu, giống nút + ở header bản cũ). */
  addRow(section: Section, index: number): void {
    const rows = [...this.rowsOf(section)()];
    rows.splice(index + 1, 0, { key: ++this.keySeq, itemName: '', itemContent: '', itemScore: 0 });
    this.rowsOf(section).set(rows);
  }

  removeRow(section: Section, index: number): void {
    const rows = [...this.rowsOf(section)()];
    rows.splice(index, 1);
    this.rowsOf(section).set(rows);
  }

  updateRow(section: Section, index: number, patch: Partial<TargetRow>): void {
    const rows = [...this.rowsOf(section)()];
    rows[index] = { ...rows[index], ...patch };
    this.rowsOf(section).set(rows);
  }

  /** flag 0 = Lưu tạm thời, 1 = Thực hiện - saveObjectTarget(flag) bản cũ. */
  saveObjectTarget(flag: '0' | '1'): void {
    const d = this.info();
    const resumeSeq = this.searchResumeSeq();
    if (!d?.seq || !resumeSeq) return;
    let msg = this.i18n.t('evs.viewAffirmTarget1.LINGSHIBAOCUN.a', 'Lưu tạm thời');
    if (flag === '1') {
      if (this.strategicTotal() > 40) {
        this.message.error(this.i18n.t('evs.objectiveShallNotExceed40.a', 'Mục tiêu chiến lược không lớn hơn 40%'));
        return;
      }
      if (this.strategicTotal() + this.operationTotal() !== 100) {
        this.message.error(this.i18n.t('evs.viewRegPersonalProbation.BILVBUSHIBAIFENZHIBAI.a', 'Tỷ lệ không phải 100%, vui lòng kiểm tra lại'));
        return;
      }
      msg = this.i18n.t('evs.viewConfirmTargetInfoAbility.SHIXING.a', 'Thực hiện');
    }
    // Validate bắt buộc như class "required" của form bản cũ.
    const all = [...this.strategicRows(), ...this.operationRows()];
    if (all.some((r) => !r.itemName.trim() || !r.itemContent.trim() || r.itemScore == null)) {
      this.message.warning(this.i18n.t('evs.viewRegPersonalTarget.msg.required', 'Vui lòng nhập đầy đủ Hạng mục đánh giá, Mục tiêu và Tỷ lệ.'));
      return;
    }
    const toItem = (r: TargetRow, itemType?: string): EvsItemSst => ({
      itemName: r.itemName.trim(),
      itemContent: r.itemContent.trim(),
      itemScore: String(r.itemScore ?? 0),
      itemType,
    });
    this.modal.confirm({
      nzTitle: `${msg} ${this.i18n.t('ess.viewMonthDetailConfirmList.MAO.a', '?')}`,
      nzOnOk: async () => {
        this.saving.set(true);
        try {
          const res = await this.service.saveAll({
            resumeSeq,
            evsObjectSeq: d.seq!,
            flag,
            items: [
              ...this.strategicRows().map((r) => toItem(r, '1')),
              ...this.operationRows().map((r) => toItem(r)),
            ],
          });
          if (res.success) {
            this.message.success(this.i18n.t(res.messageKey || 'pa.salary.canShu.caozuo_success', 'Thao tác thành công!'));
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
