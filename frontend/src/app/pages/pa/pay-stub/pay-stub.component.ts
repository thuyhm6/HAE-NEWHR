import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzTreeNodeOptions } from 'ng-zorro-antd/core/tree';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzSpinModule } from 'ng-zorro-antd/spin';

import { I18nService } from '../../../i18n/i18n.service';
import { PayStubSheetComponent } from '../../../shared/pay-stub-sheet/pay-stub-sheet.component';
import { PayStubSheetData } from '../../../shared/pay-stub-sheet/pay-stub-sheet.model';
import { printPayStubSheets } from '../../../shared/pay-stub-sheet/pay-stub-sheet.styles';
import { EvsAffirmorSetupService } from '../../evs/evs-affirmor-setup/evs-affirmor-setup.service';
import { PaPayScheduleRow, PaPayScheduleService } from '../pa-pay-schedule/pa-pay-schedule.service';
import { PayStubService } from './pay-stub.service';
import { EmpSearchInputComponent } from '../../../shared/emp-search-input/emp-search-input.component';
import { DeptTreeSelectComponent } from '../../../shared/dept-tree-select/dept-tree-select.component';

/**
 * Phiếu lương (/pa/workManagement/payStub) - port payStub.jsp dự án cũ.
 * Bộ lọc: Mã NV/Họ tên, Phòng ban (nhiều), Kế hoạch trả lương; nút Tra cứu, In.
 * Chỉ hiển thị phiếu có REAL_WAGES (giống <c:if test="${pay.personInfo.REAL_WAGES ne null}">).
 */
@Component({
  selector: 'app-pay-stub',
  standalone: true,
  imports: [
    EmpSearchInputComponent,
    CommonModule,
    FormsModule,
    NzButtonModule,
    NzIconModule,
    NzInputModule,
    NzModalModule,
    NzSelectModule,
    NzSpinModule,
    DeptTreeSelectComponent,
    PayStubSheetComponent,
  ],
  templateUrl: './pay-stub.component.html',
  styleUrl: './pay-stub.component.scss',
})
export class PayStubComponent implements OnInit {
  private readonly service = inject(PayStubService);
  private readonly payScheduleService = inject(PaPayScheduleService);
  private readonly deptService = inject(EvsAffirmorSetupService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  protected readonly i18n = inject(I18nService);

  protected readonly scheduleOptions = signal<PaPayScheduleRow[]>([]);
  protected readonly searchPayScheduleNo = signal<string | null>(null);
  protected readonly deptTreeNodes = signal<NzTreeNodeOptions[]>([]);
  protected readonly searchDeptNos = signal<string[]>([]);
  protected readonly searchEmpSearch = signal('');

  protected readonly loading = signal(false);
  protected readonly recalcing = signal(false);
  protected readonly searched = signal(false);
  protected readonly stubs = signal<PayStubSheetData[]>([]);

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    try {
      const [schedules, deptFlat] = await Promise.all([
        this.payScheduleService.getList('', '', null),
        this.deptService.getAuthorizedDepartments(),
      ]);
      this.scheduleOptions.set(schedules);
      if (schedules.length) this.searchPayScheduleNo.set(schedules[0].payScheduleNo ?? null);
      this.deptTreeNodes.set(this.deptService.buildDeptTree(deptFlat) as NzTreeNodeOptions[]);
    } catch {
      this.message.warning(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    }
  }

  /** Giống option JSP cũ: "PAY_DATE SALARY_DISTIN". */
  protected scheduleLabel(opt: PaPayScheduleRow): string {
    return [opt.payDate, opt.salaryDistinName].filter((x) => x).join(' ');
  }

  async search(): Promise<void> {
    const payScheduleNo = this.searchPayScheduleNo();
    if (!payScheduleNo) {
      this.message.warning(this.i18n.t('pa.payStub.msgSelectSchedule', 'Vui lòng chọn kế hoạch trả lương!'));
      return;
    }
    this.loading.set(true);
    this.searched.set(true);
    try {
      const list = await this.service.load({
        payScheduleNo,
        deptNos: this.searchDeptNos().join(','),
        empSearch: this.searchEmpSearch().trim(),
        lang: this.i18n.lang() || 'vi',
      });
      this.stubs.set(list.filter((s) => s.realWages !== null && s.realWages !== undefined));
    } catch {
      this.stubs.set([]);
      this.message.error(this.i18n.t('common.error', 'Lỗi'));
    } finally {
      this.loading.set(false);
    }
  }

  /** Tính lại lương cho toàn bộ nhân viên khớp bộ lọc hiện tại (chức năng bổ sung của dự án mới). */
  recalcSalary(): void {
    const payScheduleNo = this.searchPayScheduleNo();
    if (!payScheduleNo) {
      this.message.warning(this.i18n.t('pa.payStub.msgSelectSchedule', 'Vui lòng chọn kế hoạch trả lương!'));
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('pa.payStub.msgConfirmRecalc', 'Bạn có chắc muốn tính lại lương cho tất cả nhân viên trong kết quả tìm kiếm?'),
      nzOkDanger: true,
      nzOnOk: async () => {
        this.recalcing.set(true);
        try {
          const res = await this.service.recalc(payScheduleNo, this.searchDeptNos().join(','), this.searchEmpSearch().trim());
          if (res.success !== false) {
            this.message.success(res.message || this.i18n.t('common.saveSuccess', 'Lưu thành công'));
            await this.search();
          } else {
            this.message.error(res.error || res.message || this.i18n.t('common.error', 'Lỗi'));
          }
        } catch (err) {
          const body = (err as HttpErrorResponse)?.error;
          this.message.error(body?.error || body?.message || this.i18n.t('common.error', 'Lỗi'));
        } finally {
          this.recalcing.set(false);
        }
      },
    });
  }

  print(): void {
    if (!this.stubs().length) {
      this.message.warning(this.i18n.t('pa.payStub.noData', 'Không có dữ liệu'));
      return;
    }
    printPayStubSheets('vps-print-area');
  }
}
