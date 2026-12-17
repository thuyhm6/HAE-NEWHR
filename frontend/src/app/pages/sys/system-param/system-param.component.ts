import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzAlertModule } from 'ng-zorro-antd/alert';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { NzTooltipModule } from 'ng-zorro-antd/tooltip';

import { I18nService } from '../../../i18n/i18n.service';
import {
  ParamGroup,
  RunningSource,
  SystemParamResponse,
  SystemParamRow,
  SystemParamSaveItem,
  SystemParamService,
} from './system-param.service';

/** GiÃ¡ trá»‹ Ä‘ang sá»­a cá»§a 1 tham sá»‘ (chÆ°a lÆ°u). */
interface ParamEdit {
  value: string;
  useYn: 'Y' | 'N';
  /** Tham sá»‘ bÃ­ máº­t: ngÆ°á»i dÃ¹ng Ä‘Ã£ nháº­p máº­t kháº©u má»›i / báº¥m Máº·c Ä‘á»‹nh. */
  secretChanged: boolean;
}

const CARD_URL_KEY = 'card.device.url';
const CARD_USER_KEY = 'card.device.username';
const CARD_PASSWORD_KEY = 'card.device.password';

/**
 * Tham sá»‘ há»‡ thá»‘ng - URL menu cÅ© /sys/essParam/viewEssParamList (EssParamCtroller#viewEssParamList dá»± Ã¡n cÅ© chá»‰ sá»­a
 * tÃªn tham sá»‘ ESS). Theo yÃªu cáº§u má»›i, trang quáº£n lÃ½ cÃ¡c tham sá»‘ káº¿t ná»‘i/Ä‘á»“ng bá»™ cá»§a há»‡ thá»‘ng:
 * Cleverse (cháº¥m cÃ´ng, phÃª duyá»‡t), mail, mÃ¡y chá»§ quáº¹t tháº» + lá»‹ch cÃ¡c job Ä‘á»c dá»¯ liá»‡u, nháº­t kÃ½ thao tÃ¡c.
 * LÆ°u vÃ o SY_SYSTEM_PARAM; SystemParamEnvironmentPostProcessor náº¡p khi khá»Ÿi Ä‘á»™ng -> Ã¡p dá»¥ng sau khi khá»Ÿi Ä‘á»™ng láº¡i.
 * Ã” Ä‘á»ƒ trá»‘ng = dÃ¹ng giÃ¡ trá»‹ trong application.properties / biáº¿n mÃ´i trÆ°á»ng (cá»™t "Máº·c Ä‘á»‹nh").
 */
@Component({
  selector: 'app-system-param',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NzAlertModule,
    NzButtonModule,
    NzCardModule,
    NzCheckboxModule,
    NzIconModule,
    NzInputModule,
    NzModalModule,
    NzSelectModule,
    NzTableModule,
    NzTagModule,
    NzTooltipModule,
  ],
  templateUrl: './system-param.component.html',
  styleUrl: './system-param.component.scss',
})
export class SystemParamComponent implements OnInit {
  private readonly service = inject(SystemParamService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  protected readonly i18n = inject(I18nService);

  protected readonly groupOptions: { value: ParamGroup; key: string; fallback: string }[] = [
    { value: 'CLEVERSE', key: 'syp.group.CLEVERSE', fallback: 'Äá»“ng bá»™ Cleverse' },
    { value: 'APPROVAL', key: 'syp.group.APPROVAL', fallback: 'PhÃª duyá»‡t Cleverse' },
    { value: 'MAIL', key: 'syp.group.MAIL', fallback: 'Mail' },
    { value: 'CARD', key: 'syp.group.CARD', fallback: 'Äá»c dá»¯ liá»‡u quáº¹t tháº»' },
    { value: 'LOG', key: 'syp.group.LOG', fallback: 'Nháº­t kÃ½ thao tÃ¡c' },
  ];

  protected readonly paramGroup = signal<string | null>(null);
  protected readonly quickFilter = signal('');
  protected readonly rows = signal<SystemParamRow[]>([]);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly testingCard = signal(false);
  protected readonly testingKey = signal<string | null>(null);

  /** paramKey -> giÃ¡ trá»‹ Ä‘ang sá»­a */
  protected readonly edits = signal<Record<string, ParamEdit>>({});

  protected readonly filteredRows = computed(() => {
    const q = this.quickFilter().trim().toLowerCase();
    if (!q) return this.rows();
    return this.rows().filter((r) =>
      [r.paramKey, r.paramName, r.description, r.paramValue, r.runningValue]
        .some((v) => (v ?? '').toLowerCase().includes(q)),
    );
  });

  protected readonly dirtyKeys = computed(() =>
    this.rows()
      .filter((r) => this.isDirty(r))
      .map((r) => r.paramKey),
  );

  protected readonly pendingCount = computed(() => this.rows().filter((r) => r.pendingRestart).length);

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    await this.load();
  }

  // ===================== Tra cá»©u =====================

  protected search(): void {
    if (!this.dirtyKeys().length) {
      this.load();
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('syp.confirm.discardTitle', 'Bá» thay Ä‘á»•i chÆ°a lÆ°u?'),
      nzContent: this.i18n.t('syp.confirm.discard', 'CÃ³ tham sá»‘ Ä‘Ã£ sá»­a nhÆ°ng chÆ°a lÆ°u. Tra cá»©u láº¡i sáº½ bá» cÃ¡c thay Ä‘á»•i nÃ y.'),
      nzOnOk: () => this.load(),
    });
  }

  protected clearSearch(): void {
    this.paramGroup.set(null);
    this.quickFilter.set('');
    this.search();
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    try {
      const list = await this.service.getList(this.paramGroup());
      this.rows.set(list ?? []);
      this.edits.set(this.initEdits(list ?? []));
    } catch {
      this.rows.set([]);
      this.edits.set({});
      this.message.error(this.i18n.t('common.loadError', 'Lá»—i táº£i dá»¯ liá»‡u'));
    } finally {
      this.loading.set(false);
    }
  }

  private initEdits(list: SystemParamRow[]): Record<string, ParamEdit> {
    const map: Record<string, ParamEdit> = {};
    for (const r of list) {
      map[r.paramKey] = {
        value: this.isSecret(r) ? '' : (r.paramValue ?? ''),
        useYn: r.useYn === 'N' ? 'N' : 'Y',
        secretChanged: false,
      };
    }
    return map;
  }

  // ===================== Sá»­a =====================

  protected edit(r: SystemParamRow): ParamEdit {
    return this.edits()[r.paramKey] ?? { value: '', useYn: 'Y', secretChanged: false };
  }

  protected setValue(r: SystemParamRow, value: string | null): void {
    const cur = this.edit(r);
    this.edits.set({
      ...this.edits(),
      // Máº­t kháº©u: chá»‰ coi lÃ  Ä‘á»•i khi cÃ³ nháº­p (gÃµ rá»“i xÃ³a háº¿t = giá»¯ nguyÃªn); muá»‘n xÃ³a dÃ¹ng nÃºt "Máº·c Ä‘á»‹nh".
      [r.paramKey]: { ...cur, value: value ?? '', secretChanged: this.isSecret(r) ? (value ?? '') !== '' : cur.secretChanged },
    });
  }

  protected setUseYn(r: SystemParamRow, checked: boolean): void {
    this.edits.set({ ...this.edits(), [r.paramKey]: { ...this.edit(r), useYn: checked ? 'Y' : 'N' } });
  }

  /** XÃ³a giÃ¡ trá»‹ Ä‘Ã£ lÆ°u -> dÃ¹ng giÃ¡ trá»‹ application.properties / biáº¿n mÃ´i trÆ°á»ng. */
  protected resetToDefault(r: SystemParamRow): void {
    this.edits.set({ ...this.edits(), [r.paramKey]: { ...this.edit(r), value: '', secretChanged: this.isSecret(r) } });
  }

  /** HoÃ n tÃ¡c thay Ä‘á»•i chÆ°a lÆ°u cá»§a dÃ²ng. */
  protected undo(r: SystemParamRow): void {
    this.edits.set({ ...this.edits(), ...this.initEdits([r]) });
  }

  protected isDirty(r: SystemParamRow): boolean {
    const e = this.edit(r);
    const useYnChanged = e.useYn !== (r.useYn === 'N' ? 'N' : 'Y');
    if (this.isSecret(r)) return e.secretChanged || useYnChanged;
    return (e.value ?? '').trim() !== (r.paramValue ?? '') || useYnChanged;
  }

  protected isSecret(r: SystemParamRow): boolean {
    return r.isSecret === 'Y' || r.valueType === 'PASSWORD';
  }

  // ===================== LÆ°u =====================

  protected save(): void {
    const items: SystemParamSaveItem[] = this.rows()
      .filter((r) => this.isDirty(r))
      .map((r) => {
        const e = this.edit(r);
        return {
          paramKey: r.paramKey,
          paramValue: e.value.trim() === '' ? null : e.value.trim(),
          useYn: e.useYn,
          secretChanged: this.isSecret(r) ? e.secretChanged : true,
        };
      });
    if (!items.length) {
      this.message.info(this.i18n.t('syp.msg.noChange', 'KhÃ´ng cÃ³ thay Ä‘á»•i Ä‘á»ƒ lÆ°u.'));
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('syp.confirm.saveTitle', 'LÆ°u tham sá»‘ há»‡ thá»‘ng?'),
      nzContent: this.i18n.t(
        'syp.confirm.save',
        'CÃ¡c thay Ä‘á»•i chá»‰ Ä‘Æ°á»£c Ã¡p dá»¥ng sau khi khá»Ÿi Ä‘á»™ng láº¡i há»‡ thá»‘ng. Tham sá»‘ cÃ³ giÃ¡ trá»‹ sáº½ ghi Ä‘Ã¨ cáº¥u hÃ¬nh application.properties vÃ  biáº¿n mÃ´i trÆ°á»ng.',
      ),
      nzOnOk: () => this.doSave(items),
    });
  }

  private async doSave(items: SystemParamSaveItem[]): Promise<void> {
    this.saving.set(true);
    try {
      const res = await this.service.save(items);
      if (res?.success) {
        this.message.success(this.i18n.t(res.messageKey ?? 'syp.msg.saveSuccess', 'ÄÃ£ lÆ°u. Tham sá»‘ Ä‘Æ°á»£c Ã¡p dá»¥ng sau khi khá»Ÿi Ä‘á»™ng láº¡i há»‡ thá»‘ng.'));
        await this.load();
      } else {
        this.showError(res);
      }
    } catch (err: unknown) {
      this.showError((err as { error?: SystemParamResponse })?.error);
    } finally {
      this.saving.set(false);
    }
  }

  private showError(res?: SystemParamResponse | null): void {
    const title = this.i18n.t(res?.messageKey ?? 'alert.message.update_fail', 'Cáº­p nháº­t tháº¥t báº¡i');
    if (res?.message && res.message !== title) {
      this.modal.error({ nzTitle: title, nzContent: `<pre class="syp-error">${this.escapeHtml(res.message)}</pre>` });
    } else {
      this.message.error(title);
    }
  }

  // ===================== Kiá»ƒm tra káº¿t ná»‘i =====================

  /** Kiá»ƒm tra mÃ¡y chá»§ quáº¹t tháº» báº±ng giÃ¡ trá»‹ Ä‘ang nháº­p (Ã´ trá»‘ng -> dÃ¹ng giÃ¡ trá»‹ Ä‘ang Ã¡p dá»¥ng / Ä‘Ã£ lÆ°u). */
  protected async testCard(): Promise<void> {
    const byKey = (key: string) => this.rows().find((r) => r.paramKey === key);
    const value = (key: string): string | null => {
      const r = byKey(key);
      if (!r) return null;
      const e = this.edit(r);
      if (this.isSecret(r)) return e.secretChanged && e.value ? e.value : null;
      return e.value.trim() || r.fileValue || null;
    };
    this.testingCard.set(true);
    try {
      const res = await this.service.testCard({
        url: value(CARD_URL_KEY),
        username: value(CARD_USER_KEY),
        password: value(CARD_PASSWORD_KEY),
      });
      this.showTestResult(res);
    } catch (err: unknown) {
      this.showTestResult((err as { error?: SystemParamResponse })?.error);
    } finally {
      this.testingCard.set(false);
    }
  }

  protected async testUrl(r: SystemParamRow): Promise<void> {
    const url = this.edit(r).value.trim() || r.runningValue || r.fileValue || '';
    if (!url) {
      this.message.warning(this.i18n.t('syp.msg.urlInvalid', 'URL pháº£i báº¯t Ä‘áº§u báº±ng http:// hoáº·c https://'));
      return;
    }
    this.testingKey.set(r.paramKey);
    try {
      this.showTestResult(await this.service.testUrl(url));
    } catch (err: unknown) {
      this.showTestResult((err as { error?: SystemParamResponse })?.error);
    } finally {
      this.testingKey.set(null);
    }
  }

  private showTestResult(res?: SystemParamResponse | null): void {
    if (res?.success) {
      this.modal.success({ nzTitle: this.i18n.t('syp.msg.connectOk', 'Káº¿t ná»‘i thÃ nh cÃ´ng'), nzContent: this.escapeHtml(res.message ?? '') });
    } else {
      this.modal.error({
        nzTitle: this.i18n.t(res?.messageKey ?? 'syp.msg.connectFail', 'Káº¿t ná»‘i tháº¥t báº¡i'),
        nzContent: this.escapeHtml(res?.message ?? ''),
      });
    }
  }

  // ===================== Hiá»ƒn thá»‹ =====================

  protected groupLabel(group?: string): string {
    const opt = this.groupOptions.find((o) => o.value === group);
    return opt ? this.i18n.t(opt.key, opt.fallback) : (group ?? '');
  }

  protected sourceLabel(source?: RunningSource): string {
    switch (source) {
      case 'DB':
        return this.i18n.t('syp.source.DB', 'Tham sá»‘ há»‡ thá»‘ng');
      case 'ENV':
        return this.i18n.t('syp.source.ENV', 'Biáº¿n mÃ´i trÆ°á»ng');
      case 'JVM':
        return this.i18n.t('syp.source.JVM', 'JVM option');
      case 'FILE':
        return this.i18n.t('syp.source.FILE', 'application.properties');
      default:
        return this.i18n.t('syp.source.CODE', 'Máº·c Ä‘á»‹nh trong code');
    }
  }

  protected sourceColor(source?: RunningSource): string {
    return source === 'DB' ? 'blue' : source === 'ENV' || source === 'JVM' ? 'purple' : 'default';
  }

  protected boolOptions(r: SystemParamRow): { value: string; label: string }[] {
    if (r.valueType === 'FLAG') {
      return [
        { value: '1', label: this.i18n.t('syp.flag.1', '1 - Báº­t') },
        { value: '0', label: this.i18n.t('syp.flag.0', '0 - Táº¯t') },
      ];
    }
    return [
      { value: 'true', label: this.i18n.t('syp.bool.true', 'true - Báº­t') },
      { value: 'false', label: this.i18n.t('syp.bool.false', 'false - Táº¯t') },
    ];
  }

  protected placeholder(r: SystemParamRow): string {
    if (this.isSecret(r) && r.hasValue) return this.i18n.t('syp.placeholder.keepSecret', '(Ä‘Ã£ lÆ°u - Ä‘á»ƒ trá»‘ng = giá»¯ nguyÃªn)');
    return r.fileValue ? `${this.i18n.t('syp.placeholder.default', 'Máº·c Ä‘á»‹nh')}: ${r.fileValue}` : '';
  }

  private escapeHtml(text: string): string {
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
}
