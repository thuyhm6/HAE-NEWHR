import { HttpClient } from '@angular/common/http';
import { Component, computed, effect, inject, input, model, output, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { firstValueFrom } from 'rxjs';

import { I18nService } from '../../../../i18n/i18n.service';

/** Thông tin đối tượng - xem EvsPersonalTargetDto (EvsConfirmTarget1Mapper#selectObjectInfoBySeq). */
export interface EvsTargetObjectInfo {
  seq?: string;
  evsYear?: string;
  localName?: string;
  postGradeName?: string;
  deptname?: string;
  dateStarted?: string;
  mainBusinessName?: string;
  activity?: string;
  evsStartDate?: string;
  evsEndDate?: string;
  localName1?: string;
  localName2?: string;
  affirmComment1?: string;
  affirmComment2?: string;
}

/** Chỉ tiêu - xem EvsItemSstDto. itemType = 1: mục tiêu chiến lược, còn lại: mục tiêu vận hành. */
export interface EvsTargetItem {
  itemName?: string;
  itemContent?: string;
  itemType?: string;
  itemScore?: string;
}

const OBJECT_INFO_URL = '/evs/manage/api/confirmTarget1/objectInfo';
const ITEM_LIST_URL = '/evs/manage/api/personalTarget/itemList';

/**
 * Popup chi tiết mục tiêu - port evs/manage/viewConfirmTargetInfo.jsp (+ viewPersonalInfoHead_evs.jsp) dự án cũ.
 * Dùng chung cho viewConfirmTarget1/2 (có nút Xác nhận / Từ chối) và viewEvsTargetInfoList (chỉ xem).
 * Giống bản cũ: chỉ hiện nút + cho sửa ý kiến khi trạng thái đối tượng = confirmActivity (tham số ACTIVITY).
 */
@Component({
  selector: 'app-evs-target-info-modal',
  standalone: true,
  imports: [FormsModule, NzButtonModule, NzInputModule, NzModalModule, NzSpinModule],
  templateUrl: './evs-target-info-modal.component.html',
  styleUrl: './evs-target-info-modal.component.scss',
})
export class EvsTargetInfoModalComponent {
  private readonly http = inject(HttpClient);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  protected readonly i18n = inject(I18nService);

  readonly visible = model(false);
  readonly evsObjectSeq = input<string | null>(null);
  /** Tiêu đề popup (bản cũ: họ tên / số chỉ tiêu). */
  readonly title = input('');
  /** LEVEL của bản cũ: '1' / '2' = cấp xác nhận; null = chỉ xem. */
  readonly confirmLevel = input<'1' | '2' | null>(null);
  /** ACTIVITY của bản cũ: trạng thái đối tượng được phép xác nhận (14015364 / 14015365). */
  readonly confirmActivity = input<string | null>(null);
  /** Phát ra sau khi xác nhận / từ chối thành công. */
  readonly done = output<void>();

  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly info = signal<EvsTargetObjectInfo | null>(null);
  protected readonly items = signal<EvsTargetItem[]>([]);
  protected readonly comment1 = signal('');
  protected readonly comment2 = signal('');

  protected readonly strategicItems = computed(() => this.items().filter((r) => String(r.itemType) === '1'));
  protected readonly operationItems = computed(() => this.items().filter((r) => String(r.itemType) !== '1'));
  protected readonly strategicTotal = computed(() => this.sum(this.strategicItems()));
  protected readonly operationTotal = computed(() => this.sum(this.operationItems()));
  /** Bản cũ: ${viewEvsObjectInfo.ACTIVITY eq ACTIVITY} - được xác nhận / sửa ý kiến. */
  protected readonly canConfirm = computed(() => {
    const act = this.confirmActivity();
    return !!act && !!this.confirmLevel() && this.info()?.activity === act;
  });

  constructor() {
    effect(() => {
      const seq = this.evsObjectSeq();
      if (this.visible() && seq) untracked(() => this.load(seq));
    });
  }

  private async load(seq: string): Promise<void> {
    this.loading.set(true);
    this.info.set(null);
    this.items.set([]);
    try {
      const [info, items] = await Promise.all([
        firstValueFrom(this.http.get<EvsTargetObjectInfo>(OBJECT_INFO_URL, { params: { evsObjectSeq: seq } })),
        firstValueFrom(this.http.get<EvsTargetItem[]>(ITEM_LIST_URL, { params: { evsObjectSeq: seq } })),
      ]);
      this.info.set(info ?? null);
      this.items.set(items ?? []);
      this.comment1.set(info?.affirmComment1 ?? '');
      this.comment2.set(info?.affirmComment2 ?? '');
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.loading.set(false);
    }
  }

  private sum(rows: EvsTargetItem[]): number {
    return Math.round(rows.reduce((acc, r) => acc + (Number(r.itemScore) || 0), 0) * 100) / 100;
  }

  protected period(): string {
    const d = this.info();
    return d ? `${d.evsStartDate ?? ''} ~ ${d.evsEndDate ?? ''}` : '';
  }

  close(): void {
    this.visible.set(false);
  }

  /** modifyObjectActivity(flag, level) của bản cũ: flag 1 = Xác nhận, 0 = Từ chối. */
  submit(flag: '1' | '0'): void {
    const level = this.confirmLevel();
    const seq = this.evsObjectSeq();
    if (!level || !seq) return;
    const action =
      flag === '1'
        ? this.i18n.t('evs.viewConfirmTargetInfoSST.CHENGREN.a', 'Xác nhận')
        : this.i18n.t('hrm.approve.RETURN', 'Từ chối');
    this.modal.confirm({
      nzTitle: `${this.i18n.t('ess.viewMonthDetailConfirmList.QUEDINGYAO.a', 'Quyết định')} ${action} ${this.i18n.t('ess.viewMonthDetailConfirmList.MAO.a', 'Không?')}`,
      nzOnOk: async () => {
        this.saving.set(true);
        try {
          const res = await firstValueFrom(
            this.http.post<{ success?: boolean; message?: string }>(`/evs/manage/api/confirmTarget${level}/confirm`, {
              evsObjectSeq: seq,
              affirmComment: level === '2' ? this.comment2() : this.comment1(),
              affirmLevel: level,
              flag,
            }),
          );
          if (res.success) {
            this.message.success(this.i18n.t('pa.salary.canShu.caozuo_success', 'Thao tác thành công!'));
            this.close();
            this.done.emit();
          } else {
            this.message.error(res.message || this.i18n.t('common.error', 'Lỗi'));
          }
        } catch {
          this.message.error(this.i18n.t('common.error', 'Lỗi'));
        } finally {
          this.saving.set(false);
        }
      },
    });
  }
}
