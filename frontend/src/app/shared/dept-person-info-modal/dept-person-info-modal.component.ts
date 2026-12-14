import { HttpClient } from '@angular/common/http';
import { Component, effect, inject, input, model, signal } from '@angular/core';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { firstValueFrom } from 'rxjs';

import { I18nService } from '../../i18n/i18n.service';

export interface DeptPersonInfo {
  empId?: string;
  localName?: string;
  deptName?: string;
  deptNo?: string;
  postGradeNo?: string;
  mainBusiness?: string;
  positionName?: string;
  costCenterName?: string;
  shiftNoName?: string;
  empTypeName?: string;
  managerName?: string;
  dateStarted?: string;
  empOfficeName?: string;
}

const INFO_URL = '/ess/viewDept/api/deptPersonInfo';

/**
 * Popup thông tin nhân sự theo Mã NV - port ess/viewDept/viewDeptPersonalInfo.jsp
 * (viewDeptPerCtroller#viewDeptPersonalInfo, dialog 600x350 bản cũ).
 * Dùng: <app-dept-person-info-modal [(empId)]="..." [localName]="..."></app-dept-person-info-modal>
 */
@Component({
  selector: 'app-dept-person-info-modal',
  standalone: true,
  imports: [NzModalModule, NzSpinModule],
  template: `
    <nz-modal
      [nzVisible]="!!empId()"
      [nzTitle]="i18n.t('ess.viewDept.HR_XINXI_SEARCH.Z', 'Thông tin nhân sự')"
      [nzWidth]="720"
      [nzFooter]="null"
      (nzOnCancel)="empId.set(null)"
    >
      <ng-container *nzModalContent>
        <nz-spin [nzSpinning]="loading()">
          <table class="dpi-table">
            <tr>
              <th>{{ i18n.t('ess.infoApply.NAME', 'Họ tên') }}</th>
              <td>{{ localName() || info()?.localName }}</td>
              <th>{{ i18n.t('ess.infoApply.EMPID', 'Mã nhân viên') }}</th>
              <td>{{ info()?.empId }}</td>
            </tr>
            <tr>
              <th>{{ i18n.t('ess.infoApply.DEPT', 'Phòng ban') }}</th>
              <td>{{ info()?.deptName }}@if (info()?.deptNo) {[{{ info()?.deptNo }}]}</td>
              <th>{{ i18n.t('ess.infoApply.Rank', 'Chức vụ') }}</th>
              <td>{{ info()?.postGradeNo }}</td>
            </tr>
            <tr>
              <th>{{ i18n.t('org.title.MAIN_BUSINESS', 'Công việc') }}</th>
              <td>{{ info()?.mainBusiness }}</td>
              <th>{{ i18n.t('org.title.POSITION_NO', 'Chức danh') }}</th>
              <td>{{ info()?.positionName }}</td>
            </tr>
            <tr>
              <th>{{ i18n.t('hrm.empinfo.COST_CENTER_NAME_LOCAL', 'Mã chi phí') }}</th>
              <td>{{ info()?.costCenterName }}</td>
              <th>{{ i18n.t('ar.viewArBaseEmpInfoList.BANZULEIXING.b', 'Ca làm') }}</th>
              <td>{{ info()?.shiftNoName }}</td>
            </tr>
            <tr>
              <th>{{ i18n.t('org.title.EMP_TYPE', 'Loại nhân viên') }}</th>
              <td>{{ info()?.empTypeName }}</td>
              <th>{{ i18n.t('org.title.MINISTER', 'Trưởng phòng') }}</th>
              <td>{{ info()?.managerName }}</td>
            </tr>
            <tr>
              <th>{{ i18n.t('display.emp.statistics.mes206', 'Ngày vào làm') }}</th>
              <td>{{ info()?.dateStarted }}</td>
              <th>{{ i18n.t('ess.infoApply.renzhizhuangtai', 'Trạng thái') }}</th>
              <td>{{ info()?.empOfficeName }}</td>
            </tr>
          </table>
        </nz-spin>
      </ng-container>
    </nz-modal>
  `,
  styles: [
    `
      .dpi-table { width: 100%; border-collapse: collapse; }
      .dpi-table th, .dpi-table td { border: 1px solid #e8e8e8; padding: 6px 10px; width: 25%; }
      .dpi-table th { background: #fafafa; font-weight: 500; text-align: left; }
    `,
  ],
})
export class DeptPersonInfoModalComponent {
  private readonly http = inject(HttpClient);
  private readonly message = inject(NzMessageService);
  protected readonly i18n = inject(I18nService);

  /** Mã NV cần xem; null = đóng. */
  readonly empId = model<string | null>(null);
  /** Bản cũ hiển thị họ tên truyền qua URL (LOCAL_NAME). */
  readonly localName = input<string | undefined>(undefined);

  protected readonly info = signal<DeptPersonInfo | null>(null);
  protected readonly loading = signal(false);

  constructor() {
    effect(() => {
      const id = this.empId();
      if (id) void this.load(id);
    });
  }

  private async load(empId: string): Promise<void> {
    this.loading.set(true);
    this.info.set(null);
    try {
      const info = await firstValueFrom(this.http.get<DeptPersonInfo>(INFO_URL, { params: { empId } }));
      if (this.empId() === empId) this.info.set(info);
    } catch {
      this.message.error(this.i18n.t('common.loadFail', 'Tải dữ liệu thất bại!'));
    } finally {
      this.loading.set(false);
    }
  }
}
