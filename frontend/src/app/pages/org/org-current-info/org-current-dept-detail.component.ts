import { CommonModule } from '@angular/common';
import { Component, effect, inject, input, output, signal, computed } from '@angular/core';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzTableModule } from 'ng-zorro-antd/table';

import { I18nService } from '../../../i18n/i18n.service';
import { TabService } from '../../../shell/tab.service';
import { OrgChangeProcessService, OrgDeptInfo, OrgEmpInfo } from '../org-change-process.service';
import { exportRowsToXlsx } from '../org-table-export.util';
import { QuickFilterComponent } from '../../../shared/quick-filter/quick-filter.component';
import { quickFilterRows } from '../../../shared/ess-list-utils';

/**
 * Chi tiết phòng ban tổ chức hiện tại - port viewCurrentOrgDetailInfo.jsp dự án cũ: bảng thông tin phòng
 * ban (trưởng phòng, loại tổ chức, mã chi phí) + danh sách nhân viên "Total: n[EMP_CNT]". Bấm mã nhân viên
 * mở hồ sơ nhân viên. Dùng chung cho viewCurrentOrgInfo (bên phải cây) và popup của viewOrgInfo.
 * deptNo rỗng = phòng ban gốc (đúng SQL cũ).
 */
@Component({
  selector: 'app-org-current-dept-detail',
  standalone: true,
  imports: [QuickFilterComponent, CommonModule, NzButtonModule, NzIconModule, NzTableModule],
  templateUrl: './org-current-dept-detail.component.html',
  styleUrl: './org-current-dept-detail.component.scss',
})
export class OrgCurrentDeptDetailComponent {
  readonly deptNo = input<string | null>(null);
  /** Phát ra khi đã mở tab hồ sơ nhân viên - popup dùng để tự đóng (bản cũ $.pdialog.closeCurrent()). */
  readonly navigated = output<void>();

  private readonly service = inject(OrgChangeProcessService);
  private readonly tabs = inject(TabService);
  private readonly message = inject(NzMessageService);
  protected readonly i18n = inject(I18nService);

  protected readonly dept = signal<OrgDeptInfo | null>(null);
  protected readonly employees = signal<OrgEmpInfo[]>([]);

  /** Lọc nhanh trên dữ liệu đã tải. */
  protected readonly quickFilter = signal('');
  protected readonly filteredEmployees = computed(() => quickFilterRows(this.employees(), this.quickFilter()));
  protected readonly loading = signal(false);
  private requestId = 0;

  constructor() {
    effect(() => {
      void this.load(this.deptNo());
    });
  }

  private async load(deptNo: string | null): Promise<void> {
    const id = ++this.requestId;
    this.loading.set(true);
    try {
      const res = await this.service.getCurrentOrgDetail(deptNo);
      if (id !== this.requestId) return;
      this.dept.set(res?.dept ?? null);
      this.employees.set(res?.employees ?? []);
    } catch {
      if (id !== this.requestId) return;
      this.dept.set(null);
      this.employees.set([]);
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      if (id === this.requestId) this.loading.set(false);
    }
  }

  protected managerText(d: OrgDeptInfo): string {
    return d.empId ? `${d.localName ?? ''}/${d.empId}/${d.postGradeName ?? ''}` : '';
  }

  protected openEmployee(emp: OrgEmpInfo): void {
    if (!emp.personId) return;
    this.tabs.openTab(
      `/hrm/empinfo/viewPersonalInfo?PERSON_ID=${encodeURIComponent(emp.personId)}`,
      this.i18n.t('hrm.empinfo.COOMPREHENSIVE_INTRODUCTION.Z', 'Hồ sơ nhân viên'),
      'route',
    );
    this.navigated.emit();
  }

  protected exportExcel(): void {
    const t = (k: string, f: string) => this.i18n.t(k, f);
    exportRowsToXlsx(
      `nhan_vien_${this.dept()?.deptNo ?? ''}.xlsx`,
      'NhanVien',
      [
        [
          'No.',
          t('org.title.LOCAL_NAME', 'Họ tên'),
          t('org.title.EMPID', 'Mã nhân viên'),
          t('org.title.POST_GRADE_NAME', 'Chức vụ'),
          t('org.title.EMP_TYPE', 'Loại nhân viên'),
          t('org.title.EMP_OFFICE_NAME', 'Trạng thái'),
        ],
      ],
      this.employees().map((e, i) => [i + 1, e.localName, e.empId, e.postGradeName, e.empTypeName, e.empOfficeName]),
    );
  }
}
