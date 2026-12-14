import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTabsModule } from 'ng-zorro-antd/tabs';

import { TABLE_PAGE_SIZE_OPTIONS, TABLE_DEFAULT_PAGE_SIZE } from '../../../core/config/table-pagination.config';
import { I18nService } from '../../../i18n/i18n.service';
import { ArPersonalListService } from '../../ess/ar-personal-list/ar-personal-list.service';
import { EvsCommonService, EvsEmployeeOption, EvsResumeOption } from '../shared/evs-common.service';
import { EvsEmployeePickerComponent } from '../shared/evs-employee-picker/evs-employee-picker.component';
import { EvsSchedulePanelService, EvsScheduleRow, ScheduleType, SyCodeOption } from './evs-schedule-panel.service';

const TYPES: ScheduleType[] = ['CPNY', 'DEPT', 'EMP'];

/** Dòng đang sửa trên lưới (tương đương các td editable + modifyFlag của JSP cũ). */
interface EditRow extends EvsScheduleRow {
  key: number;
  checked: boolean;
  modified: boolean;
  start: Date | null;
  end: Date | null;
  active: boolean;
  /** Ô "Họ tên" tab Cá nhân: từ khóa đang gõ để tra nhân viên. */
  empKeyword: string;
}

interface DeptOption {
  value: string;
  label: string;
}

function parseDdMmYyyy(value: string | undefined): Date | null {
  if (!value) return null;
  const [d, m, y] = value.split('/');
  if (!d || !m || !y) return null;
  const date = new Date(Number(y), Number(m) - 1, Number(d));
  return isNaN(date.getTime()) ? null : date;
}

function formatDdMmYyyy(value: Date | null): string {
  if (!value) return '';
  const d = String(value.getDate()).padStart(2, '0');
  const m = String(value.getMonth() + 1).padStart(2, '0');
  return `${d}/${m}/${value.getFullYear()}`;
}

/**
 * Lịch đánh giá - port viewEvsSchedulePanel.jsp + viewEvsScheduleInfoList.jsp (EvsManageCtroller cũ).
 * 3 tab Công ty / Phòng ban / Cá nhân, sửa trực tiếp trên lưới (Giai đoạn thực hiện, ngày bắt đầu/kết thúc,
 * Sử dụng; phòng ban ở tab Phòng ban, nhân viên ở tab Cá nhân) rồi bấm "Lưu" để lưu các dòng đã sửa.
 * Khác bản cũ: "Thêm mới" chỉ thêm dòng trên lưới, đến khi "Lưu" mới ghi DB (bản cũ chèn dòng trống ngay).
 */
@Component({
  selector: 'app-evs-schedule-panel',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NzButtonModule,
    NzCheckboxModule,
    NzDatePickerModule,
    NzIconModule,
    NzInputModule,
    NzModalModule,
    NzSelectModule,
    NzTableModule,
    NzTabsModule,
    EvsEmployeePickerComponent,
  ],
  templateUrl: './evs-schedule-panel.component.html',
  styleUrl: './evs-schedule-panel.component.scss',
})
export class EvsSchedulePanelComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;

  private readonly service = inject(EvsSchedulePanelService);
  private readonly common = inject(EvsCommonService);
  private readonly deptService = inject(ArPersonalListService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  private readonly route = inject(ActivatedRoute);
  protected readonly i18n = inject(I18nService);

  protected readonly types = TYPES;
  private evsType = '';
  private keySeed = 0;

  protected readonly resumeOptions = signal<EvsResumeOption[]>([]);
  protected readonly resumeSeq = signal<string | null>(null);
  protected readonly evsStepOptions = signal<SyCodeOption[]>([]);
  protected readonly deptOptions = signal<DeptOption[]>([]);
  protected readonly tabIndex = signal(0);

  protected readonly rows = signal<Record<ScheduleType, EditRow[]>>({ CPNY: [], DEPT: [], EMP: [] });
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);

  /** Đợt đã kết thúc (ACTIVITY = 4): JSP cũ ẩn Thêm/Xóa/Lưu ở tab Phòng ban & Cá nhân. */
  protected readonly resumeClosed = computed(
    () => this.resumeOptions().find((r) => r.seq === this.resumeSeq())?.activity === '4',
  );

  // ── Popup chọn nhân viên (tab Cá nhân) ──
  protected readonly pickerVisible = signal(false);
  protected readonly pickerKeyword = signal('');
  private pickerRow: EditRow | null = null;

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    this.evsType = this.route.snapshot.queryParamMap.get('evsType') || '';
    try {
      const [resumes, steps, depts] = await Promise.all([
        this.common.getResumeOptions(this.evsType),
        this.service.getEvsStepOptions(),
        this.deptService.getAuthorizedDepartments().catch(() => []),
      ]);
      this.resumeOptions.set(resumes);
      this.evsStepOptions.set(steps);
      this.deptOptions.set(depts.map((d) => ({ value: d.id, label: `${d.id} > ${d.text}` })));
      this.resumeSeq.set(this.common.pickResumeSeq(resumes));
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Không tải được dữ liệu'));
    }
    await this.search();
  }

  protected tabTitle(type: ScheduleType): string {
    switch (type) {
      case 'CPNY':
        return this.i18n.t('evs.viewEvsSchedulePanel.GONGSIRICHENG.a', 'Công ty');
      case 'DEPT':
        return this.i18n.t('evs.viewEvsSchedulePanel.BUMENRICHENG.a', 'Phòng ban');
      default:
        return this.i18n.t('evs.viewEvsSchedulePanel.GERENRICHENG.a', 'Cá nhân');
    }
  }

  /** Nút thao tác: tab Công ty luôn hiện, tab Phòng ban/Cá nhân ẩn khi đợt đã kết thúc (như JSP cũ). */
  protected canEdit(type: ScheduleType): boolean {
    return type === 'CPNY' || !this.resumeClosed();
  }

  protected onResumeChange(seq: string | null): void {
    this.resumeSeq.set(seq);
    this.common.rememberResumeSeq(seq);
    void this.search();
  }

  async search(): Promise<void> {
    const resumeSeq = this.resumeSeq();
    if (!resumeSeq) {
      this.rows.set({ CPNY: [], DEPT: [], EMP: [] });
      return;
    }
    this.loading.set(true);
    try {
      const [cpny, dept, emp] = await Promise.all(TYPES.map((t) => this.service.getList(resumeSeq, t)));
      this.rows.set({ CPNY: cpny.map((r) => this.toEditRow(r)), DEPT: dept.map((r) => this.toEditRow(r)), EMP: emp.map((r) => this.toEditRow(r)) });
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Không tải được dữ liệu'));
    } finally {
      this.loading.set(false);
    }
  }

  private toEditRow(r: EvsScheduleRow): EditRow {
    return {
      ...r,
      key: ++this.keySeed,
      checked: false,
      modified: false,
      start: parseDdMmYyyy(r.startDate),
      end: parseDdMmYyyy(r.endDate),
      active: r.activity === '1',
      empKeyword: r.name ?? '',
    };
  }

  private refresh(type: ScheduleType): void {
    this.rows.update((all) => ({ ...all, [type]: [...all[type]] }));
  }

  /** Đánh dấu dòng đã sửa (modifyFlag = "modify" ở JSP cũ). */
  protected touch(type: ScheduleType, row: EditRow): void {
    row.modified = true;
    this.refresh(type);
  }

  protected allChecked(type: ScheduleType): boolean {
    const list = this.rows()[type];
    return list.length > 0 && list.every((r) => r.checked);
  }

  protected setAllChecked(type: ScheduleType, checked: boolean): void {
    this.rows()[type].forEach((r) => (r.checked = checked));
    this.refresh(type);
  }

  protected allActive(type: ScheduleType): boolean {
    const list = this.rows()[type];
    return list.length > 0 && list.every((r) => r.active);
  }

  /** Checkbox "Sử dụng" ở tiêu đề cột - chọn/bỏ chọn cả cột. */
  protected setAllActive(type: ScheduleType, active: boolean): void {
    this.rows()[type].forEach((r) => {
      if (r.active !== active) {
        r.active = active;
        r.modified = true;
      }
    });
    this.refresh(type);
  }

  protected onDeptChange(type: ScheduleType, row: EditRow, deptNo: string | null): void {
    row.no = deptNo ?? '';
    const label = this.deptOptions().find((d) => d.value === deptNo)?.label ?? '';
    row.name = label.includes(' > ') ? label.substring(label.indexOf(' > ') + 3) : label;
    this.touch(type, row);
  }

  protected stepName(code: string | undefined): string {
    return this.evsStepOptions().find((o) => o.codeNo === code)?.codeName ?? '';
  }

  // ── Tab Cá nhân: tra nhân viên theo mã/tên (submitKeyClick_affirmorPEvsSch bản cũ) ──

  protected async lookupEmployee(row: EditRow): Promise<void> {
    const keyword = (row.empKeyword ?? '').trim();
    if (keyword === (row.name ?? '')) return;
    if (!keyword) {
      this.applyEmployee(row, null);
      return;
    }
    try {
      const list = await this.common.searchEmployee(keyword, this.resumeSeq() ?? '');
      if (list.length === 1) {
        this.applyEmployee(row, list[0]);
        return;
      }
    } catch {
      // Lỗi tra cứu: mở popup để người dùng tìm lại.
    }
    this.pickerRow = row;
    this.pickerKeyword.set(keyword);
    this.pickerVisible.set(true);
  }

  protected onPicked(emp: EvsEmployeeOption): void {
    if (this.pickerRow) this.applyEmployee(this.pickerRow, emp);
    this.pickerRow = null;
  }

  private applyEmployee(row: EditRow, emp: EvsEmployeeOption | null): void {
    row.no = emp?.empid ?? '';
    row.name = emp?.localName ?? '';
    row.personId = emp?.personId ?? '';
    row.postGradeName = emp?.postGradeName ?? '';
    row.empKeyword = row.name;
    this.touch('EMP', row);
  }

  // ── Thêm / Xóa / Lưu ──

  protected addRow(type: ScheduleType): void {
    const row = this.toEditRow({ scheduleType: type, resumeSeq: this.resumeSeq() ?? '', activity: '1' });
    row.modified = true;
    this.rows.update((all) => ({ ...all, [type]: [...all[type], row] }));
  }

  protected deleteChecked(type: ScheduleType): void {
    const checked = this.rows()[type].filter((r) => r.checked);
    if (!checked.length) {
      this.message.warning(this.i18n.t('org.title.SELECT_DELETEDATA', 'Xin chọn dữ liệu cần xóa'));
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('button.delete.sure', 'Đồng ý xóa không?'),
      nzOkDanger: true,
      nzOnOk: async () => {
        const seqs = checked.map((r) => r.seq).filter((s): s is string => !!s);
        if (seqs.length) {
          try {
            const res = await this.service.deleteBatch(seqs);
            if (!res.success) {
              this.message.error(res.message || this.i18n.t(res.messageKey || 'alert.message.delete_fail', 'Xóa thất bại!'));
              return;
            }
            this.message.success(this.i18n.t(res.messageKey || 'alert.message.delete_success', 'Xóa thành công!'));
          } catch {
            this.message.error(this.i18n.t('alert.message.delete_fail', 'Xóa thất bại!'));
            return;
          }
          await this.search();
        } else {
          // Chỉ là dòng mới chưa lưu: bỏ khỏi lưới.
          this.rows.update((all) => ({ ...all, [type]: all[type].filter((r) => !r.checked) }));
        }
      },
    });
  }

  protected save(type: ScheduleType): void {
    const list = this.rows()[type];
    const changed = list.filter((r) => r.modified);
    if (!changed.length) {
      this.message.info(this.i18n.t('ess.message.NO_NEED_TO_SAVE_DATA', 'Không có dữ liệu cần lưu'));
      return;
    }
    const payload: EvsScheduleRow[] = changed.map((r) => ({
      seq: r.seq,
      resumeSeq: this.resumeSeq() ?? '',
      scheduleType: type,
      no: r.no,
      name: r.name,
      personId: r.personId,
      postGradeName: r.postGradeName,
      evsStep: r.evsStep,
      startDate: formatDdMmYyyy(r.start),
      endDate: formatDdMmYyyy(r.end),
      activity: r.active ? '1' : '0',
      // ORDER_NO = vị trí dòng trên lưới như bản cũ.
      orderNo: String(list.indexOf(r)),
    }));
    this.modal.confirm({
      nzTitle: this.i18n.t('ess.message.confirm_sava', 'Đồng ý lưu không?'),
      nzOnOk: async () => {
        this.saving.set(true);
        try {
          const res = await this.service.saveBatch(payload);
          if (!res.success) {
            this.message.error(res.message || this.i18n.t(res.messageKey || 'alert.message.add_fail', 'Lưu thất bại!'));
            return;
          }
          this.message.success(this.i18n.t(res.messageKey || 'alert.message.add_success', 'Lưu thành công!'));
          await this.search();
        } catch {
          this.message.error(this.i18n.t('alert.message.add_fail', 'Lưu thất bại!'));
        } finally {
          this.saving.set(false);
        }
      },
    });
  }
}
