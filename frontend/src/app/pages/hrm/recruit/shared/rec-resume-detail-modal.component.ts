import { Component, effect, inject, input, model, signal } from '@angular/core';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzSpinModule } from 'ng-zorro-antd/spin';

import { I18nService } from '../../../../i18n/i18n.service';
import { REC_FILE_DOWNLOAD_URL, RecEmployeeRow, RecruitService } from '../recruit.service';

/**
 * Popup thông tin ứng viên khi bấm vào tên trên lưới (changeURL_person -> dialog
 * /hrm/recruit/addSingleRecPageHub?REC_EMPLOYEE_NO=... 900x400 ở các JSP cũ, nhánh HAE).
 * Dùng: <app-rec-resume-detail-modal [(recEmployeeNo)]="..." [empName]="..."></app-rec-resume-detail-modal>
 */
@Component({
  selector: 'app-rec-resume-detail-modal',
  standalone: true,
  imports: [NzModalModule, NzSpinModule],
  template: `
    <nz-modal
      [nzVisible]="!!recEmployeeNo()"
      [nzTitle]="empName() || info()?.empName || i18n.t('recruit.detail.title', 'Thông tin ứng viên')"
      [nzWidth]="900"
      [nzFooter]="null"
      (nzOnCancel)="recEmployeeNo.set(null)"
    >
      <ng-container *nzModalContent>
        <nz-spin [nzSpinning]="loading()">
          @if (info(); as d) {
            <table class="rrdm-table" id="rrdm-table">
              <tr>
                <th>{{ i18n.t('empsubject.candidateName', 'Họ tên') }}</th>
                <td>{{ d.empName }}</td>
                <th>{{ i18n.t('empsubject.officePhone', 'Điện thoại') }}</th>
                <td>{{ d.empTelphone }}</td>
                <th>{{ i18n.t('hrm.viewpassportFamily.SHENFENZHENGHAOMA.b', 'CMND') }}</th>
                <td>{{ d.certNumber }}</td>
              </tr>
              <tr>
                <th>{{ i18n.t('hr.viewDisabled.title.DISABLED_AFFIRM_DATE', 'Ngày cấp') }}</th>
                <td>{{ d.idcardStartDate }}</td>
                <th>{{ i18n.t('hr.viewCredential.title.CREDENTIAL_SOURCE', 'Nơi cấp') }}</th>
                <td>{{ d.idcardAddress }}</td>
                <th>{{ i18n.t('main.home.message.chushengriqi', 'Ngày sinh') }}</th>
                <td>{{ d.empBirthday }}</td>
              </tr>
              <tr>
                <th>{{ i18n.t('hrm.empinfo.ORIGIN.Z', 'Nơi sinh') }}</th>
                <td>{{ d.empAddress }}</td>
                <th>{{ i18n.t('empsubject.sexName', 'Giới tính') }}</th>
                <td>{{ d.sexName }}</td>
                <th>{{ i18n.t('hr.viewCondSql.title.GUOJI', 'Quốc tịch') }}</th>
                <td>{{ d.nationalityName }}</td>
              </tr>
              <tr>
                <th>{{ i18n.t('hrm.empinfo.MARITAL_STATUS_NAME', 'Tình trạng hôn nhân') }}</th>
                <td>{{ d.maritalStatusName }}</td>
                <th>{{ i18n.t('hr.viewPersonalInfo.title.FINAL_SCHOOL', 'Trường tốt nghiệp') }}</th>
                <td>{{ d.finalSchool }}</td>
                <th>{{ i18n.t('hr.viewPersonalInfo.title.FINAL_DEGREE_NAME', 'Trình độ học vấn') }}</th>
                <td>{{ d.finalEduName }}</td>
              </tr>
              <tr>
                <th>{{ i18n.t('hr.viewPersonalInfo.title.SUBJECTNAME', 'Chuyên ngành') }}</th>
                <td>{{ d.subject }}</td>
                <th>{{ i18n.t('hr.viewPersonalInfo.title.END_DATE', 'Ngày tốt nghiệp') }}</th>
                <td>{{ d.finalGradDate }}</td>
                <th>{{ i18n.t('hrm.recruitManage.BIYECHENGJI.Z', 'Xếp loại TN') }}</th>
                <td>{{ d.graduationAchievementName }}</td>
              </tr>
              <tr>
                <th>{{ i18n.t('hrm.recruitManage.PINGJUNFENSHU.Z', 'Điểm TB') }}</th>
                <td>{{ d.averageScore }}</td>
                <th>{{ i18n.t('hrm.empinfo.Foreign_language_ability', 'Trình độ ngoại ngữ') }}</th>
                <td>{{ d.languageAbilityName }}</td>
                <th>{{ i18n.t('hrm.empinfo.WORK_DUTY.Z', 'Vị trí công việc') }}</th>
                <td>{{ d.workDuty }}</td>
              </tr>
              <tr>
                <th>{{ i18n.t('hrm.addRecPage.interviewPeriod.k', 'Đợt tuyển dụng') }}</th>
                <td>{{ d.interviewPeriod }}</td>
                <th>{{ i18n.t('hr.viewWorkInfo.title.CPNY_NAME', 'Đơn vị làm việc') }}</th>
                <td colspan="3" class="rrdm-pre">{{ d.oldCompany }}</td>
              </tr>
              <tr>
                <th>{{ i18n.t('pa.ins.alert.message.exportdata.fileAdd', 'File') }}</th>
                <td colspan="5">
                  @if (d.filePath) {
                    <a id="rrdm-file-link" [href]="downloadUrl(d.recEmployeeNo)" target="_blank" rel="noopener">{{ d.fileName }}</a>
                  }
                </td>
              </tr>
            </table>
          }
        </nz-spin>
      </ng-container>
    </nz-modal>
  `,
  styles: [
    `
      .rrdm-table { width: 100%; border-collapse: collapse; }
      .rrdm-table th, .rrdm-table td { border: 1px solid #e8e8e8; padding: 6px 10px; }
      .rrdm-table th { background: #fafafa; font-weight: 500; text-align: right; width: 14%; white-space: nowrap; }
      .rrdm-table td { width: 19%; }
      .rrdm-pre { white-space: pre-wrap; word-break: break-word; }
    `,
  ],
})
export class RecResumeDetailModalComponent {
  private readonly service = inject(RecruitService);
  private readonly message = inject(NzMessageService);
  protected readonly i18n = inject(I18nService);

  /** REC_EMPLOYEE_NO cần xem; null = đóng. */
  readonly recEmployeeNo = model<string | null>(null);
  /** Tiêu đề popup = họ tên ứng viên (như $.pdialog.open(href, ..., empName) bản cũ). */
  readonly empName = input<string | undefined>(undefined);

  protected readonly info = signal<RecEmployeeRow | null>(null);
  protected readonly loading = signal(false);

  constructor() {
    effect(() => {
      const no = this.recEmployeeNo();
      if (no) void this.load(no);
    });
  }

  protected downloadUrl(recEmployeeNo: string): string {
    return `${REC_FILE_DOWNLOAD_URL}?recEmployeeNo=${encodeURIComponent(recEmployeeNo)}`;
  }

  private async load(no: string): Promise<void> {
    this.loading.set(true);
    this.info.set(null);
    try {
      const info = await this.service.getRecPageInfo(no);
      if (this.recEmployeeNo() === no) this.info.set(info);
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.loading.set(false);
    }
  }
}
