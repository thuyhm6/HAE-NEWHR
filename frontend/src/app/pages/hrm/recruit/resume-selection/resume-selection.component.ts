import { CommonModule } from '@angular/common';
import { Component, OnInit, WritableSignal, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';

import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../../../core/config/table-pagination.config';
import { I18nService } from '../../../../i18n/i18n.service';
import { AttendanceExForBatchService, SyCodeOption } from '../../../ess/attendance-ex-for-batch/attendance-ex-for-batch.service';
import { REC_CODE, RecEmployeeRow, RecruitService, errorBody, quickFilterRows } from '../recruit.service';
import { RecResumeDetailModalComponent } from '../shared/rec-resume-detail-modal.component';

/**
 * Chọn hồ sơ - port /hrm/recruit/resumeSelection (resumeSelection.jsp, ResumeSelectionCtroller) dự án cũ, nhánh HAE.
 * - Tra cứu: họ tên, trình độ, CMND, điện thoại, phỏng vấn hay chưa, trạng thái (mới / lưu trữ),
 *   điểm TB từ~đến, ngoại ngữ, xếp loại TN.
 * - Chọn nhiều dòng rồi "Sắp xếp phỏng vấn" (REC_TYPE=1) hoặc "Lưu trữ" (REC_TYPE=2).
 * - Bấm họ tên mở popup thông tin ứng viên.
 */
@Component({
  selector: 'app-resume-selection',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NzButtonModule,
    NzCardModule,
    NzCheckboxModule,
    NzFormModule,
    NzGridModule,
    NzIconModule,
    NzInputModule,
    NzModalModule,
    NzSelectModule,
    NzTableModule,
    RecResumeDetailModalComponent,
  ],
  templateUrl: './resume-selection.component.html',
  styleUrl: './resume-selection.component.scss',
})
export class ResumeSelectionComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;

  private readonly service = inject(RecruitService);
  private readonly codeService = inject(AttendanceExForBatchService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  protected readonly i18n = inject(I18nService);

  protected readonly eduOptions = signal<SyCodeOption[]>([]);
  protected readonly interviewedOptions = signal<SyCodeOption[]>([]);
  protected readonly languageOptions = signal<SyCodeOption[]>([]);
  protected readonly gradOptions = signal<SyCodeOption[]>([]);

  // Điều kiện tra cứu
  protected readonly searchKey = signal('');
  protected readonly searchEdu = signal<string | null>(null);
  protected readonly searchCertNumber = signal('');
  protected readonly searchTelphone = signal('');
  protected readonly searchInterviewed = signal<string | null>(null);
  /** Trạng thái hồ sơ: 0 = mới (mặc định), 2 = lưu trữ. */
  protected readonly searchType = signal<string>('0');
  protected readonly searchScoreFrom = signal('');
  protected readonly searchScoreTo = signal('');
  protected readonly searchLanguage = signal<string | null>(null);
  protected readonly searchGrad = signal<string | null>(null);

  protected readonly rows = signal<RecEmployeeRow[]>([]);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly quickFilter = signal('');
  protected readonly pageIndex = signal(1);
  protected readonly pageSize = signal(TABLE_DEFAULT_PAGE_SIZE);
  protected readonly checked = signal<Set<string>>(new Set());

  protected readonly viewRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));
  protected readonly allChecked = computed(
    () => this.viewRows().length > 0 && this.viewRows().every((r) => this.checked().has(r.recEmployeeNo)),
  );
  protected readonly someChecked = computed(
    () => !this.allChecked() && this.viewRows().some((r) => this.checked().has(r.recEmployeeNo)),
  );

  // Popup thông tin ứng viên
  protected readonly detailNo = signal<string | null>(null);
  protected readonly detailName = signal<string | undefined>(undefined);

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    const load = (parent: string, target: WritableSignal<SyCodeOption[]>) =>
      this.codeService
        .getCodeList(parent)
        .then((list) => target.set(list ?? []))
        .catch(() => target.set([]));
    load(REC_CODE.finalEdu, this.eduOptions);
    load(REC_CODE.interviewed, this.interviewedOptions);
    load(REC_CODE.languageAbility, this.languageOptions);
    load(REC_CODE.graduationAchievement, this.gradOptions);
    await this.search();
  }

  protected optionLabel(opt: SyCodeOption): string {
    return opt.codeName || opt.nameVi || opt.codeNo;
  }

  protected async search(): Promise<void> {
    this.loading.set(true);
    try {
      const list = await this.service.getResumeSelectionList({
        key: this.searchKey(),
        finalEduCode: this.searchEdu() ?? undefined,
        certNumber: this.searchCertNumber(),
        empTelphone: this.searchTelphone(),
        mianyn: this.searchInterviewed() ?? undefined,
        type: this.searchType(),
        startAverageScore: this.searchScoreFrom(),
        endAverageScore: this.searchScoreTo(),
        languageAbility: this.searchLanguage() ?? undefined,
        graduationAchievement: this.searchGrad() ?? undefined,
      });
      this.rows.set(list ?? []);
      this.checked.set(new Set());
      this.pageIndex.set(1);
    } catch {
      this.rows.set([]);
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.loading.set(false);
    }
  }

  protected toggleAll(value: boolean): void {
    const next = new Set(this.checked());
    this.viewRows().forEach((r) => (value ? next.add(r.recEmployeeNo) : next.delete(r.recEmployeeNo)));
    this.checked.set(next);
  }

  protected toggleRow(no: string, value: boolean): void {
    const next = new Set(this.checked());
    if (value) next.add(no);
    else next.delete(no);
    this.checked.set(next);
  }

  protected openDetail(row: RecEmployeeRow): void {
    this.detailName.set(row.empName);
    this.detailNo.set(row.recEmployeeNo);
  }

  /** flag: '1' = sắp xếp phỏng vấn, '2' = lưu trữ (validateCallbackUpdateResume(obj) bản cũ). */
  protected confirmUpdate(flag: '1' | '2'): void {
    const nos = this.rows()
      .filter((r) => this.checked().has(r.recEmployeeNo))
      .map((r) => r.recEmployeeNo);
    if (!nos.length) {
      this.message.info(this.i18n.t('hrm.empinfo.NOTSAVE_DATA', 'Không có dữ liệu cần lưu'));
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('zxc.hr.viewEvaluate.title.SAVE_CONFIRM', 'Đồng ý lưu không?'),
      nzOnOk: async () => {
        this.saving.set(true);
        try {
          const res = await this.service.updateResumeType(flag, nos);
          if (res.success) {
            this.message.success(this.i18n.t(res.messageKey ?? 'alert.message.add_success', 'Thêm thành công!'));
            await this.search();
          } else {
            this.message.error(res.message || this.i18n.t(res.messageKey ?? 'alert.message.add_fail', 'Lưu thất bại!'));
          }
        } catch (err) {
          const body = errorBody(err);
          this.message.error(body?.message || this.i18n.t('alert.message.add_fail', 'Lưu thất bại!'));
        } finally {
          this.saving.set(false);
        }
      },
    });
  }
}
