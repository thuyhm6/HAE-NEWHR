import { HttpClient } from '@angular/common/http';
import { Component, inject, input, model, signal, effect } from '@angular/core';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzMessageService } from 'ng-zorro-antd/message';
import { firstValueFrom } from 'rxjs';

import { I18nService } from '../../i18n/i18n.service';

export interface EmpPositionEmpInfo {
  localName?: string;
  empId?: string;
  deptName?: string;
  postGradeNo?: string;
}

export interface EmpPositionHistoryRow {
  startDate?: string;
  transCode?: string;
  deptName?: string;
  mainBusiness?: string;
  postGrade?: string;
}

const EMP_INFO_URL = '/ess/viewDept/api/manageEmpPositionInfo/empInfo';
const HISTORY_URL = '/ess/viewDept/api/manageEmpPositionInfo/insideExperience';

/**
 * Popup quá trình điều động của 1 nhân viên - port ess/viewDept/ManageEmpPositionSinglList.jsp
 * (mở từ ManageEmpPositionInfoList và viewDeptPersonalInfoManageList bản cũ, $.pdialog 1200x500).
 * Dùng: <app-emp-position-history-modal [(personId)]="..." [title]="..."></app-emp-position-history-modal>
 * (personId = null thì đóng).
 */
@Component({
  selector: 'app-emp-position-history-modal',
  standalone: true,
  imports: [NzModalModule, NzTableModule, NzButtonModule],
  template: `
    <nz-modal
      [nzVisible]="!!personId()"
      [nzTitle]="title()"
      [nzWidth]="1000"
      [nzFooter]="null"
      (nzOnCancel)="personId.set(null)"
    >
      <ng-container *nzModalContent>
        <table class="eph-info">
          <tr>
            <th>{{ i18n.t('alert.pa.pasalarycanshu.xingming', 'Họ tên') }}</th>
            <td>{{ info()?.localName }}</td>
            <th>{{ i18n.t('ess.infoApply.EMPID', 'Mã nhân viên') }}</th>
            <td>{{ info()?.empId }}</td>
          </tr>
          <tr>
            <th>{{ i18n.t('ess.infoApply.DEPT', 'Phòng ban') }}</th>
            <td>{{ info()?.deptName }}</td>
            <th>{{ i18n.t('ess.infoApply.Rank', 'Chức vụ') }}</th>
            <td>{{ info()?.postGradeNo }}</td>
          </tr>
        </table>
        <nz-table
          id="eph-table"
          #ephTable
          nzBordered
          nzSize="small"
          [nzData]="rows()"
          [nzLoading]="loading()"
          [nzShowPagination]="false"
          [nzFrontPagination]="false"
          [nzScroll]="{ y: '320px' }"
          [nzNoResult]="i18n.t('ess.message.NOT_FOUND_DATA', 'Không tìm thấy dữ liệu!')"
        >
          <thead>
            <tr>
              <th nzAlign="center">{{ i18n.t('hrm.empinfo.starter_START_DATE', 'Thời gian') }}</th>
              <th nzAlign="center">{{ i18n.t('org.title.EXPERIENCE_TYPE_NAME', 'Quyết định') }}</th>
              <th nzAlign="center">{{ i18n.t('ess.infoApply.DEPT', 'Phòng ban') }}</th>
              <th nzAlign="center">{{ i18n.t('org.title.MAIN_BUSINESS', 'Công việc') }}</th>
              <th nzAlign="center">{{ i18n.t('ess.infoApply.Rank', 'Chức vụ') }}</th>
            </tr>
          </thead>
          <tbody>
            @for (r of ephTable.data; track $index) {
              <tr>
                <td nzAlign="center">{{ r.startDate }}</td>
                <td nzAlign="center">{{ r.transCode }}</td>
                <td nzAlign="center">{{ r.deptName }}</td>
                <td nzAlign="center">{{ r.mainBusiness }}</td>
                <td nzAlign="center">{{ r.postGrade }}</td>
              </tr>
            }
          </tbody>
        </nz-table>
      </ng-container>
    </nz-modal>
  `,
  styles: [
    `
      .eph-info { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
      .eph-info th, .eph-info td { border: 1px solid #e8e8e8; padding: 6px 10px; width: 25%; }
      .eph-info th { background: #fafafa; font-weight: 500; text-align: left; }
    `,
  ],
})
export class EmpPositionHistoryModalComponent {
  private readonly http = inject(HttpClient);
  private readonly message = inject(NzMessageService);
  protected readonly i18n = inject(I18nService);

  /** PERSON_ID cần xem; đặt null để đóng popup. */
  readonly personId = model<string | null>(null);
  readonly title = input<string>('');

  protected readonly info = signal<EmpPositionEmpInfo | null>(null);
  protected readonly rows = signal<EmpPositionHistoryRow[]>([]);
  protected readonly loading = signal(false);

  constructor() {
    effect(() => {
      const id = this.personId();
      if (id) {
        void this.load(id);
      }
    });
  }

  private async load(personId: string): Promise<void> {
    this.loading.set(true);
    this.info.set(null);
    this.rows.set([]);
    try {
      const [info, rows] = await Promise.all([
        firstValueFrom(this.http.get<EmpPositionEmpInfo>(EMP_INFO_URL, { params: { personId } })),
        firstValueFrom(this.http.get<EmpPositionHistoryRow[]>(HISTORY_URL, { params: { personId } })),
      ]);
      if (this.personId() === personId) {
        this.info.set(info);
        this.rows.set(rows ?? []);
      }
    } catch {
      this.message.error(this.i18n.t('common.loadFail', 'Tải dữ liệu thất bại!'));
    } finally {
      this.loading.set(false);
    }
  }
}
