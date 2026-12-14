import { Component, effect, inject, model, signal } from '@angular/core';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzTableModule } from 'ng-zorro-antd/table';

import { I18nService } from '../../../../i18n/i18n.service';
import { RecInterviewer, RecruitService } from '../recruit.service';

/**
 * Popup "Tình hình phỏng vấn" - ý kiến từng người phỏng vấn
 * (viewInterviewAffirmList.jsp, dialog 900x400 bản cũ).
 * Dùng: <app-rec-affirm-modal [(recInterviewNo)]="..."></app-rec-affirm-modal>
 */
@Component({
  selector: 'app-rec-affirm-modal',
  standalone: true,
  imports: [NzModalModule, NzTableModule],
  template: `
    <nz-modal
      [nzVisible]="!!recInterviewNo()"
      [nzTitle]="i18n.t('pa.ins.alert.message.title.clickForDetail', 'Xem')"
      [nzWidth]="900"
      [nzFooter]="null"
      (nzOnCancel)="recInterviewNo.set(null)"
    >
      <ng-container *nzModalContent>
        <nz-table
          id="ram-table"
          [nzData]="rows()"
          [nzLoading]="loading()"
          [nzShowPagination]="false"
          [nzFrontPagination]="false"
          nzSize="small"
          nzBordered
        >
          <thead>
            <tr>
              <th class="ram-center" nzWidth="50px">No.</th>
              <th class="ram-center">{{ i18n.t('alert.pa.pasalarycanshu.shehao', 'Mã nhân viên') }}</th>
              <th class="ram-center">{{ i18n.t('alert.pa.pasalarycanshu.xingming', 'Họ tên') }}</th>
              <th class="ram-center">{{ i18n.t('ar.attendanceView.viewNoSwipingCard.deptName', 'Phòng ban') }}</th>
              <th class="ram-center">{{ i18n.t('ess.trans.title.postGradeName', 'Chức vụ') }}</th>
              <th class="ram-center">{{ i18n.t('ar.attendanceView.viewNoSwipingCard.status', 'Trạng thái') }}</th>
              <th class="ram-center">{{ i18n.t('hr.viewCompetence.title.MARK', 'Điểm số') }}</th>
              <th class="ram-center">{{ i18n.t('hr.hrm.empinfo.Interview.opinion', 'Ý kiến') }}</th>
            </tr>
          </thead>
          <tbody>
            @for (r of rows(); track $index; let i = $index) {
              <tr>
                <td class="ram-center">{{ i + 1 }}</td>
                <td class="ram-center">{{ r.empid }}</td>
                <td class="ram-center">{{ r.localName }}</td>
                <td class="ram-center">{{ r.deptName }}</td>
                <td class="ram-center">{{ r.postGradeName }}</td>
                <td class="ram-center">{{ flagLabel(r.affirmFlag) }}</td>
                <td class="ram-center">{{ r.score }}</td>
                <td class="ram-center">{{ r.affirmRemark }}</td>
              </tr>
            }
          </tbody>
        </nz-table>
      </ng-container>
    </nz-modal>
  `,
  styles: [`.ram-center { text-align: center; }`],
})
export class RecAffirmModalComponent {
  private readonly service = inject(RecruitService);
  private readonly message = inject(NzMessageService);
  protected readonly i18n = inject(I18nService);

  /** REC_INTERVIEW_NO cần xem; null = đóng. */
  readonly recInterviewNo = model<string | null>(null);

  protected readonly rows = signal<RecInterviewer[]>([]);
  protected readonly loading = signal(false);

  constructor() {
    effect(() => {
      const no = this.recInterviewNo();
      if (no) void this.load(no);
    });
  }

  protected flagLabel(flag?: string): string {
    switch (String(flag ?? '')) {
      case '0':
        return this.i18n.t('ess.affirmApply.title.remark.shenpizhong', 'Đang duyệt');
      case '1':
        return this.i18n.t('ess.affirmApply.title.remark.tongguo', 'Duyệt');
      case '2':
        return this.i18n.t('ess.affirmApply.title.remark.foujue', 'Từ chối');
      default:
        return '';
    }
  }

  private async load(no: string): Promise<void> {
    this.loading.set(true);
    this.rows.set([]);
    try {
      const list = await this.service.getInterviewAffirmList(no);
      if (this.recInterviewNo() === no) this.rows.set(list ?? []);
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.loading.set(false);
    }
  }
}
