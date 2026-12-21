import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzTreeNodeOptions } from 'ng-zorro-antd/core/tree';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzTableModule } from 'ng-zorro-antd/table';
import * as XLSX from 'xlsx';

import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../../core/config/table-pagination.config';
import { I18nService } from '../../../i18n/i18n.service';
import { ArPersonalListService } from '../../ess/ar-personal-list/ar-personal-list.service';
import { buildDeptTree } from '../../hrm/contract/contract-info.util';
import { DeptManageRow, DepartManagerListService } from './depart-manager-list.service';
import { DeptTreeSelectComponent } from '../../../shared/dept-tree-select/dept-tree-select.component';
import { QuickFilterComponent } from '../../../shared/quick-filter/quick-filter.component';
import { quickFilterRows } from '../../../shared/ess-list-utils';

type FlagField = 'lockAttenFlag' | 'lockOtFlag' | 'lockAttenExFlag';

/** Date → dd/MM/yyyy. */
function formatDate(d: Date | null): string {
  if (!d) return '';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${d.getFullYear()}`;
}

/**
 * Quản lý khóa chấm công phòng ban - port từ ar/attendanceSettings/viewDepartManagerList.jsp (dự án cũ):
 * - Tra cứu theo ngày + phòng ban (tick "gồm phòng con"), bảng dạng cây (thụt lề theo cấp).
 * - Mỗi dòng 3 checkbox: Nghỉ phép (LOCK_ATTEN_FLAG) / Tăng ca (LOCK_OT_FLAG) / Bất thường (LOCK_ATTEN_EX_FLAG),
 *   checkbox ở header chọn/bỏ cả cột; nút Lưu ghi toàn bộ dòng đang hiển thị.
 * - Mở/Đóng đồng loạt theo khoảng ngày + phòng ban đang chọn ở bộ lọc.
 * - Xuất Excel (.xlsx) phía client thay cho /disc/autoExcel/exportLOtImportExcel?SQL_SEQMEAN=45.
 */
@Component({
  selector: 'app-depart-manager-list',
  standalone: true,
  imports: [
    QuickFilterComponent,
    FormsModule,
    NzButtonModule,
    NzCardModule,
    NzCheckboxModule,
    NzDatePickerModule,
    NzFormModule,
    NzIconModule,
    NzModalModule,
    NzTableModule,
    DeptTreeSelectComponent,
  ],
  templateUrl: './depart-manager-list.component.html',
  styleUrl: './depart-manager-list.component.scss',
})
export class DepartManagerListComponent implements OnInit {
  private readonly service = inject(DepartManagerListService);
  private readonly commonService = inject(ArPersonalListService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  protected readonly i18n = inject(I18nService);

  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;
  protected readonly dateFormat = 'dd/MM/yyyy';

  protected readonly lockDate = signal<Date | null>(new Date());
  protected readonly deptNo = signal<string | null>(null);
  protected readonly deptNodes = signal<NzTreeNodeOptions[]>([]);

  protected readonly startDate = signal<Date | null>(null);
  protected readonly endDate = signal<Date | null>(null);

  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly unifying = signal(false);
  protected readonly rows = signal<DeptManageRow[]>([]);

  /** Lọc nhanh trên dữ liệu đã tải. */
  protected readonly quickFilter = signal('');
  protected readonly filteredRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));

  protected readonly allAtten = computed(() => this.columnState('lockAttenFlag'));
  protected readonly allOt = computed(() => this.columnState('lockOtFlag'));
  protected readonly allAttenEx = computed(() => this.columnState('lockAttenExFlag'));

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    const depts = await this.commonService.getAuthorizedDepartments().catch(() => []);
    this.deptNodes.set(buildDeptTree(depts));
    await this.search();
  }

  async search(): Promise<void> {
    this.loading.set(true);
    try {
      this.rows.set(await this.service.getList(formatDate(this.lockDate()), this.deptNo()));
    } catch {
      this.rows.set([]);
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.loading.set(false);
    }
  }

  isChecked(row: DeptManageRow, field: FlagField): boolean {
    return Number(row[field]) === 1;
  }

  setFlag(row: DeptManageRow, field: FlagField, checked: boolean): void {
    this.rows.update((list) => list.map((r) => (r === row ? { ...r, [field]: checked ? 1 : 0 } : r)));
  }

  setColumn(field: FlagField, checked: boolean): void {
    const visible = new Set(this.filteredRows());
    this.rows.update((list) => list.map((r) => (visible.has(r) ? { ...r, [field]: checked ? 1 : 0 } : r)));
  }

  indent(row: DeptManageRow): number {
    return Math.max(0, (row.treeLevel ?? 1) - 1) * 18;
  }

  save(): void {
    const list = this.rows();
    if (!list.length) {
      this.message.info(this.i18n.t('ess.message.NO_NEED_TO_SAVE_DATA', 'Không có dữ liệu cần lưu'));
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('ess.message.confirm_sava', 'Đồng ý lưu không?'),
      nzOnOk: async () => {
        this.saving.set(true);
        try {
          const res = await this.service.save(
            list.map((r) => ({
              manageNo: r.manageNo,
              lockAttenFlag: this.isChecked(r, 'lockAttenFlag') ? 1 : 0,
              lockOtFlag: this.isChecked(r, 'lockOtFlag') ? 1 : 0,
              lockAttenExFlag: this.isChecked(r, 'lockAttenExFlag') ? 1 : 0,
            })),
          );
          this.notify(res.success, res.messageKey);
          if (res.success) await this.search();
        } catch {
          this.message.error(this.i18n.t('alert.message.add_fail', 'Lưu thất bại!'));
        } finally {
          this.saving.set(false);
        }
      },
    });
  }

  unify(flag: 0 | 1): void {
    if (!this.startDate()) {
      this.message.info(this.i18n.t('alert.message.please_select_begin_time.b', 'Xin chọn thời gian bắt đầu'));
      return;
    }
    if (!this.endDate()) {
      this.message.info(this.i18n.t('alert.message.please_select_end_time.b', 'Xin chọn thời gian kết thúc'));
      return;
    }
    const deptNo = this.deptNo();
    if (!deptNo) {
      this.message.info(this.i18n.t('alert.trans.message.selectDept', 'Xin chọn phòng ban'));
      return;
    }
    const title =
      flag === 0
        ? this.i18n.t('alert.message.confirm_all_open.b', 'Đồng ý mở xin phép không?')
        : this.i18n.t('alert.message.confirm_all_locked.b', 'Đồng ý đóng xin phép không?');
    this.modal.confirm({
      nzTitle: title,
      nzOnOk: async () => {
        this.unifying.set(true);
        try {
          const res = await this.service.unify({
            deptNo,
            startDate: formatDate(this.startDate()),
            endDate: formatDate(this.endDate()),
            flag,
          });
          this.notify(res.success, res.messageKey);
          if (res.success) await this.search();
        } catch {
          this.message.error(this.i18n.t('alert.message.add_fail', 'Lưu thất bại!'));
        } finally {
          this.unifying.set(false);
        }
      },
    });
  }

  exportExcel(): void {
    const yes = (v?: number) => (Number(v) === 1 ? 'Y' : 'N');
    const header = [
      this.i18n.t('public.title.deptName', 'Phòng ban'),
      this.i18n.t('ess.infoApply.date', 'Ngày'),
      this.i18n.t('ess.attendance.state', 'Nghỉ phép'),
      this.i18n.t('ess.attendance.ot', 'Tăng ca'),
      this.i18n.t('ess.title.attendance_anomaly', 'Bất thường'),
      this.i18n.t('hrm.empinfo.UPDATED_BY', 'Người thay đổi'),
      this.i18n.t('hrm.empinfo.UPDATE_DATE', 'Thời gian thay đổi'),
    ];
    const data = this.rows().map((r) => [
      `${' '.repeat(Math.max(0, (r.treeLevel ?? 1) - 1) * 2)}${r.deptName ?? ''}`,
      r.lockDate ?? '',
      yes(r.lockAttenFlag),
      yes(r.lockOtFlag),
      yes(r.lockAttenExFlag),
      r.updatedBy ?? '',
      r.updateDate ?? '',
    ]);
    const ws = XLSX.utils.aoa_to_sheet([header, ...data]);
    ws['!cols'] = [{ wch: 40 }, { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 30 }, { wch: 20 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'DepartManager');
    XLSX.writeFile(wb, `DepartManagerList_${formatDate(this.lockDate()).replace(/\//g, '')}.xlsx`);
  }

  private columnState(field: FlagField): { all: boolean; some: boolean } {
    const list = this.rows();
    const count = list.filter((r) => this.isChecked(r, field)).length;
    return { all: list.length > 0 && count === list.length, some: count > 0 && count < list.length };
  }

  private notify(success: boolean, key?: string): void {
    const text = this.i18n.t(key ?? '', success ? 'Lưu thành công!' : 'Lưu thất bại!');
    if (success) this.message.success(text);
    else this.message.error(text);
  }
}
