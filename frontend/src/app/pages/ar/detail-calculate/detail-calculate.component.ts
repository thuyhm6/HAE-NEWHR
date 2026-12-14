import { CommonModule, formatDate } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzTreeNodeOptions } from 'ng-zorro-antd/core/tree';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzRadioModule } from 'ng-zorro-antd/radio';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzTreeSelectModule } from 'ng-zorro-antd/tree-select';

import { I18nService } from '../../../i18n/i18n.service';
import { ArPersonalListService } from '../../ess/ar-personal-list/ar-personal-list.service';
import { EmployeeSearchResult, SstOtApplyService } from '../../ess/sst-ot-apply/sst-ot-apply.service';
import { buildDeptTree } from '../../hrm/contract/contract-info.util';
import { DetailCalType, DetailCalculatePayload, DetailCalculateService, SupervisorOption } from './detail-calculate.service';

/**
 * Tính công chi tiết - port từ ar/attendanceMintenance/viewArDetailCalculate.jsp.
 * 3 loại tính (Phòng ban / Nhân viên / NV chấm công), khoảng ngày, xác nhận rồi gọi
 * AR_DETAIL_CAL_P; chuỗi kết quả thủ tục trả về được hiển thị bên dưới form như bản cũ.
 */
@Component({
  selector: 'app-detail-calculate',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NzButtonModule,
    NzCardModule,
    NzCheckboxModule,
    NzDatePickerModule,
    NzIconModule,
    NzInputModule,
    NzModalModule,
    NzRadioModule,
    NzSelectModule,
    NzSpinModule,
    NzTreeSelectModule,
  ],
  templateUrl: './detail-calculate.component.html',
  styleUrl: './detail-calculate.component.scss',
})
export class DetailCalculateComponent implements OnInit {
  private readonly service = inject(DetailCalculateService);
  private readonly deptService = inject(ArPersonalListService);
  private readonly empService = inject(SstOtApplyService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  protected readonly i18n = inject(I18nService);

  // Bản cũ mặc định chọn "Phòng ban", ngày để trống.
  protected readonly caltype = signal<DetailCalType>('dept');
  protected readonly fromDate = signal<Date | null>(null);
  protected readonly toDate = signal<Date | null>(null);

  protected readonly deptTreeNodes = signal<NzTreeNodeOptions[]>([]);
  protected readonly selectedDeptCode = signal<string | null>(null);
  protected readonly sonDeptFlag = signal(false);

  protected readonly personId = signal('');
  protected readonly personDisplay = signal('');

  protected readonly supervisors = signal<SupervisorOption[]>([]);
  protected readonly supervisorId = signal<string | null>(null);

  protected readonly calculating = signal(false);
  protected readonly resultText = signal<string | null>(null);

  protected readonly empPickerVisible = signal(false);
  protected readonly empPickerSearchResults = signal<EmployeeSearchResult[]>([]);
  protected readonly empPickerSearching = signal(false);
  private empPickerSearchTimer: ReturnType<typeof setTimeout> | undefined;

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    const [depts, sups] = await Promise.all([
      this.deptService.getAuthorizedDepartments().catch(() => []),
      this.service.getSupervisors().catch(() => [] as SupervisorOption[]),
    ]);
    this.deptTreeNodes.set(buildDeptTree(depts));
    this.supervisors.set(sups);
    // Bản cũ chọn sẵn NV chấm công là người đăng nhập.
    this.supervisorId.set(sups.find((s) => s.selfFlag === 'Y')?.supervisorId ?? sups[0]?.supervisorId ?? null);
  }

  protected supervisorLabel(s: SupervisorOption): string {
    return `${s.empId ?? ''} - ${s.localName ?? ''}`;
  }

  openEmpPicker(): void {
    this.empPickerSearchResults.set([]);
    this.empPickerVisible.set(true);
  }

  closeEmpPicker(): void {
    this.empPickerVisible.set(false);
  }

  onEmpPickerSearch(keyword: string): void {
    if (this.empPickerSearchTimer) {
      clearTimeout(this.empPickerSearchTimer);
    }
    const kw = keyword.trim();
    if (!kw) {
      this.empPickerSearchResults.set([]);
      return;
    }
    this.empPickerSearchTimer = setTimeout(async () => {
      this.empPickerSearching.set(true);
      try {
        this.empPickerSearchResults.set(await this.empService.searchEmployees(kw));
      } catch {
        this.empPickerSearchResults.set([]);
      } finally {
        this.empPickerSearching.set(false);
      }
    }, 300);
  }

  onEmpPickerSelected(personId: string | null): void {
    if (!personId) return;
    const emp = this.empPickerSearchResults().find((e) => e.personId === personId);
    if (emp) {
      this.personId.set(emp.personId ?? '');
      this.personDisplay.set(`${emp.empId ?? ''} - ${emp.localName ?? ''}`);
    }
    this.closeEmpPicker();
  }

  private toApiDate(value: Date | null): string {
    // Bản cũ dùng WdatePicker định dạng yyyy-MM-dd gửi thẳng cho thủ tục.
    return value ? formatDate(value, 'yyyy-MM-dd', 'en-US') : '';
  }

  runCalculate(): void {
    const fromDate = this.toApiDate(this.fromDate());
    const toDate = this.toApiDate(this.toDate());
    if (!fromDate || !toDate) {
      this.message.error(this.i18n.t('ar.alert.message.viewCompanyCalendar.datenull', 'Thời gian bắt đầu hoặc kết thúc không được trống!'));
      return;
    }
    if (fromDate > toDate) {
      this.message.error(this.i18n.t('ar.viewardetailcaculate.title.caldate', 'Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu'));
      return;
    }

    const payload: DetailCalculatePayload = { caltype: this.caltype(), fromDate, toDate };
    if (this.caltype() === 'dept') {
      if (!this.selectedDeptCode()) {
        this.message.error(this.i18n.t('ar.alert.message.addempshift.choosedept', 'Xin chọn phòng ban'));
        return;
      }
      payload.deptId = this.selectedDeptCode()!;
      payload.sonDeptFlag = this.sonDeptFlag() ? 'YES' : 'NO';
    } else if (this.caltype() === 'emp') {
      if (!this.personId()) {
        this.message.error(this.i18n.t('ar.alert.message.viewardetailcaculate.chooseperson', 'Xin chọn nhân viên'));
        return;
      }
      payload.personId = this.personId();
    } else {
      if (!this.supervisorId()) {
        this.message.error(this.i18n.t('ar.alert.message.viewardetailcaculate.choosesupervisior', 'Xin chọn NV chấm công'));
        return;
      }
      payload.supervisorId = this.supervisorId()!;
    }

    this.modal.confirm({
      nzTitle: this.i18n.t('ar.alert.message.viewardetailcaculate.canstart', 'Bắt đầu tính toán không?'),
      nzOnOk: () => this.doRun(payload),
    });
  }

  private async doRun(payload: DetailCalculatePayload): Promise<void> {
    this.calculating.set(true);
    this.resultText.set(null);
    try {
      const res = await this.service.run(payload);
      if (res.success) {
        this.resultText.set(res.result ?? '');
      } else {
        this.message.error(res.message || this.i18n.t('common.error', 'Lỗi'));
      }
    } catch {
      this.message.error(this.i18n.t('common.error', 'Lỗi'));
    } finally {
      this.calculating.set(false);
    }
  }
}
