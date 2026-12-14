import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalService } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';

import { I18nService } from '../../../i18n/i18n.service';
import { TabService } from '../../../shell/tab.service';
import { RESUME_CONFIRMED, ResumeOption, ResumeProcessInfo } from '../org-change-process.service';
import { OrgResumeProcessService, ResumeProcessType } from './org-resume-process.service';

/** Bước dạng liên kết - mở trang tương ứng với phiên bản đang chọn (navTabNum của bản cũ). */
interface LinkStep {
  path: string;
  titleKey: string;
  titleFallback: string;
  /** Thêm query RESUME_NO (bản cũ truyền RESUME_NO cho mọi link trừ Lịch sử thay đổi-phòng ban). */
  extraQuery?: string;
}

const LINKS: Record<string, LinkStep> = {
  composeOrg: { path: '/org/orgManage/viewComposeOrg', titleKey: 'org.title.ORG_CONSTITUTE', titleFallback: 'Thiết lập tổ chức' },
  deptManager: { path: '/org/orgManage/viewDeptManagerCheck', titleKey: 'org.title.OCCUPANT_CHECK', titleFallback: 'Kiểm tra trưởng bộ phận' },
  experience: { path: '/org/orgManage/viewOrgExperirnceInsideList', titleKey: 'org.title.ORDERS_CHECK', titleFallback: 'Kiểm tra quyết định' },
  preExperience: { path: '/org/orgManage/viewOrgPreExperirnceInsideList', titleKey: 'org.title.PRORDERS_CHECK', titleFallback: 'Kiểm tra quyết định dự kiến' },
  deptChange: { path: '/org/orgManage/viewOrgChangeInfoList', titleKey: 'org.title.UPDATE_RESUME_DEPT', titleFallback: 'Lịch sử thay đổi-phòng ban' },
  changeCheck: { path: '/org/orgManage/viewCommonOrgTreeInfo', titleKey: 'org.title.UPDATE_CHECK', titleFallback: 'Kiểm tra thay đổi', extraQuery: 'targetRel=viewChangeInfoList' },
};

/**
 * Quy trình xử lý thay đổi tổ chức (/org/orgManage/viewResumeProcess) - port viewResumeProcess.jsp dự án cũ:
 *  - Trạng thái = tên mã ACTIVITY của phiên bản; phiên bản đã xác nhận (14013947) thì ẩn nút Thực hiện.
 *  - 4 bước checkbox (copyOrg/scfl/sczz/qdzz): màu xanh = đã thực hiện (cờ *_FLAG = 1), cam = chưa; bước
 *    "Hình thành tổ chức mới" đã thực hiện thì khóa. Mỗi lần chỉ được chọn 1 bước, có hỏi xác nhận.
 *  - Các bước còn lại là liên kết mở trang tương ứng (kèm RESUME_NO).
 * Sơ đồ 4 nhóm giữ layout CSS sẵn có (.orp-*) thay cho ảnh nền resume_process.jpg của bản cũ.
 */
@Component({
  selector: 'app-org-resume-process',
  standalone: true,
  imports: [CommonModule, FormsModule, NzButtonModule, NzIconModule, NzSelectModule],
  templateUrl: './org-resume-process.component.html',
  styleUrl: './org-resume-process.component.scss',
})
export class OrgResumeProcessComponent implements OnInit {
  private readonly service = inject(OrgResumeProcessService);
  private readonly route = inject(ActivatedRoute);
  private readonly tabs = inject(TabService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  protected readonly i18n = inject(I18nService);

  protected readonly resumeOptions = signal<ResumeOption[]>([]);
  protected readonly loading = signal(false);
  protected readonly executing = signal(false);
  protected readonly selectedNo = signal<string | null>(null);
  protected readonly processInfo = signal<ResumeProcessInfo | null>(null);

  protected chkCopyOrg = false;
  protected chkScfl = false;
  protected chkSczz = false;
  protected chkQdzz = false;

  protected readonly confirmed = computed(() => this.processInfo()?.activity === RESUME_CONFIRMED);

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    const queryResume = this.route.snapshot.queryParamMap.get('RESUME_NO');
    this.loading.set(true);
    try {
      const list = (await this.service.getResumes()) ?? [];
      this.resumeOptions.set(list);
      this.selectedNo.set(list.find((r) => r.no === queryResume)?.no ?? list[0]?.no ?? null);
    } catch {
      this.resumeOptions.set([]);
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.loading.set(false);
    }
    await this.loadProcess();
  }

  protected resumeLabel(r: ResumeOption): string {
    return `${r.no}   ${r.resumeName ?? ''}`.trim();
  }

  protected async onResumeChange(no: string | null): Promise<void> {
    this.selectedNo.set(no);
    await this.loadProcess();
  }

  private async loadProcess(): Promise<void> {
    this.chkCopyOrg = this.chkScfl = this.chkSczz = this.chkQdzz = false;
    const no = this.selectedNo();
    if (!no) {
      this.processInfo.set(null);
      return;
    }
    try {
      this.processInfo.set(await this.service.getProcess(no));
    } catch {
      this.processInfo.set(null);
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    }
  }

  /** Cờ *_FLAG = '1' nghĩa là bước đã thực hiện (bản cũ tô chữ xanh #0A258F, chưa thì cam #ff8000). */
  protected done(type: ResumeProcessType): boolean {
    const p = this.processInfo();
    if (!p) return false;
    const flag = { copyOrg: p.copyFlag, scfl: p.scflFlag, sczz: p.sczzFlag, qdzz: p.qdzzFlag }[type];
    return String(flag ?? '') === '1';
  }

  protected execute(): void {
    const resumeNo = this.selectedNo();
    const selected: ResumeProcessType[] = [];
    if (this.chkCopyOrg) selected.push('copyOrg');
    if (this.chkScfl) selected.push('scfl');
    if (this.chkSczz) selected.push('sczz');
    if (this.chkQdzz && !this.done('qdzz')) selected.push('qdzz');

    if (!resumeNo || selected.length === 0) {
      this.message.error(this.i18n.t('org.title.SELECT_EXECUTE', 'Xin chọn quy trình muốn thực hiện'));
      return;
    }
    if (selected.length > 1) {
      this.message.error(this.i18n.t('org.orgManage.STEP_BY_STEP.Z', 'Xin thực hiện lần lượt'));
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('org.title.IS_SELECT_EXECUTE', 'Đồng ý thực hiện không?'),
      nzOnOk: async () => {
        this.executing.set(true);
        try {
          const res = await this.service.execute(resumeNo, selected[0]);
          if (res.success) {
            this.message.success(this.i18n.t(res.messageKey || '', 'Thực hiện thành công'));
            await this.loadProcess();
          } else {
            this.message.error(res.message || this.i18n.t(res.messageKey || '', 'Thất bại'));
          }
        } catch {
          this.message.error(this.i18n.t('liang.alert.message.ess.trans.operation_failure', 'Thất bại'));
        } finally {
          this.executing.set(false);
        }
      },
    });
  }

  protected open(key: keyof typeof LINKS): void {
    const link = LINKS[key];
    const no = this.selectedNo();
    const query = [link.extraQuery, no ? `RESUME_NO=${encodeURIComponent(no)}` : null].filter(Boolean).join('&');
    this.tabs.openTab(link.path + (query ? `?${query}` : ''), this.i18n.t(link.titleKey, link.titleFallback), 'route');
  }
}
