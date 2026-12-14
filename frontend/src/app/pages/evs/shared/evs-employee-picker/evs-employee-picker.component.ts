import { Component, effect, inject, input, model, output, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzTableModule } from 'ng-zorro-antd/table';

import { I18nService } from '../../../../i18n/i18n.service';
import { EvsCommonService, EvsEmployeeOption } from '../evs-common.service';

/**
 * Popup chọn người đánh giá - thay cho popup /ar/attendanceMintenance/viewAddAffirmList (+ viewAddAffirmEvsList)
 * của các trang EVS dự án cũ. Mở với từ khóa có sẵn thì tự tra cứu ngay.
 */
@Component({
  selector: 'app-evs-employee-picker',
  standalone: true,
  imports: [FormsModule, NzButtonModule, NzIconModule, NzInputModule, NzModalModule, NzTableModule],
  template: `
    <nz-modal
      [nzVisible]="visible()"
      [nzTitle]="i18n.t('pa.insurance.title.lookUpAndBack', 'Tra cứu')"
      nzWidth="640px"
      [nzFooter]="null"
      (nzOnCancel)="visible.set(false)"
    >
      <ng-container *nzModalContent>
        <div class="eep-search">
          <input
            id="eep-keyword"
            nz-input
            nzSize="small"
            [placeholder]="i18n.t('org.title.INPUT_KEY_SELECT', 'Nhập từ khóa rồi Enter')"
            [ngModel]="keyword()"
            (ngModelChange)="keyword.set($event)"
            (keydown.enter)="search()"
          />
          <button id="eep-search-btn" nz-button nzType="primary" nzSize="small" [nzLoading]="loading()" (click)="search()">
            <span nz-icon nzType="search"></span>
          </button>
        </div>
        <nz-table #t [nzData]="results()" [nzLoading]="loading()" nzSize="small" [nzPageSize]="10" [nzScroll]="{ y: '320px' }">
          <thead>
            <tr>
              <th nzWidth="90px">{{ i18n.t('ess.infoApply.EMP_ID', 'Mã nhân viên') }}</th>
              <th>{{ i18n.t('alert.pa.pasalarycanshu.xingming', 'Họ tên') }}</th>
              <th>{{ i18n.t('ess.infoApply.DEPT_NAME', 'Phòng ban') }}</th>
              <th nzWidth="110px">{{ i18n.t('org.title.POST_GRADE_NAME', 'Chức vụ') }}</th>
            </tr>
          </thead>
          <tbody>
            @for (emp of t.data; track emp.personId) {
              <tr class="eep-row" (click)="pick(emp)">
                <td>{{ emp.empid }}</td>
                <td>{{ emp.localName }}</td>
                <td>{{ emp.deptname }}</td>
                <td>{{ emp.postGradeName }}</td>
              </tr>
            }
          </tbody>
        </nz-table>
      </ng-container>
    </nz-modal>
  `,
  styles: [
    `
      .eep-search {
        display: flex;
        gap: 6px;
        margin-bottom: 8px;
      }
      .eep-row {
        cursor: pointer;
      }
    `,
  ],
})
export class EvsEmployeePickerComponent {
  private readonly common = inject(EvsCommonService);
  protected readonly i18n = inject(I18nService);

  readonly visible = model(false);
  /** Từ khóa ban đầu (mã NV / họ tên). */
  readonly initialKeyword = input('');
  readonly resumeSeq = input<string | null>(null);
  readonly picked = output<EvsEmployeeOption>();

  protected readonly keyword = signal('');
  protected readonly results = signal<EvsEmployeeOption[]>([]);
  protected readonly loading = signal(false);

  constructor() {
    effect(() => {
      if (!this.visible()) return;
      untracked(() => {
        this.keyword.set(this.initialKeyword());
        this.results.set([]);
        if (this.keyword().trim()) this.search();
      });
    });
  }

  async search(): Promise<void> {
    const kw = this.keyword().trim();
    if (!kw) return;
    this.loading.set(true);
    try {
      this.results.set(await this.common.searchEmployee(kw, this.resumeSeq() ?? ''));
    } catch {
      this.results.set([]);
    } finally {
      this.loading.set(false);
    }
  }

  pick(emp: EvsEmployeeOption): void {
    this.picked.emit(emp);
    this.visible.set(false);
  }
}
