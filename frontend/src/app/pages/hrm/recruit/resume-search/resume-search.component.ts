import { CommonModule, formatDate } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';

import { TABLE_DEFAULT_PAGE_SIZE, TABLE_PAGE_SIZE_OPTIONS } from '../../../../core/config/table-pagination.config';
import { I18nService } from '../../../../i18n/i18n.service';
import { AttendanceExForBatchService, SyCodeOption } from '../../../ess/attendance-ex-for-batch/attendance-ex-for-batch.service';
import { REC_CODE, RecEmployeeRow, RecruitService, quickFilterRows, shortText } from '../recruit.service';
import { RecAffirmModalComponent } from '../shared/rec-affirm-modal.component';
import { RecResumeDetailModalComponent } from '../shared/rec-resume-detail-modal.component';

/**
 * Tra cứu hồ sơ - port /hrm/recruit/resumeSearch (resumeSearch.jsp, ResumeSearchCtroller) dự án cũ, nhánh HAE.
 * - Tra cứu: họ tên, đơn vị làm việc, điện thoại, trình độ, kinh nghiệm (=/>=, năm), trạng thái,
 *   tình hình phỏng vấn, đợt tuyển dụng từ ngày.
 * - Bấm họ tên: popup thông tin ứng viên; "Xem": popup ý kiến phỏng vấn (chưa phỏng vấn thì báo lỗi).
 */
@Component({
  selector: 'app-resume-search',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NzButtonModule,
    NzCardModule,
    NzDatePickerModule,
    NzFormModule,
    NzGridModule,
    NzIconModule,
    NzInputModule,
    NzSelectModule,
    NzTableModule,
    RecAffirmModalComponent,
    RecResumeDetailModalComponent,
  ],
  templateUrl: './resume-search.component.html',
  styleUrl: './resume-search.component.scss',
})
export class ResumeSearchComponent implements OnInit {
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;
  protected readonly shortText = shortText;

  private readonly service = inject(RecruitService);
  private readonly codeService = inject(AttendanceExForBatchService);
  private readonly message = inject(NzMessageService);
  protected readonly i18n = inject(I18nService);

  protected readonly eduOptions = signal<SyCodeOption[]>([]);

  protected readonly searchKey = signal('');
  protected readonly searchCompany = signal('');
  protected readonly searchTelphone = signal('');
  protected readonly searchEdu = signal<string | null>(null);
  /** 0 = bằng, 1 = lớn hơn hoặc bằng. */
  protected readonly searchEqOrMore = signal<string>('0');
  protected readonly searchConcount = signal('');
  /** REC_TYPE: '' = tất cả, 0 mới, 1 sắp xếp PV, 2 lưu trữ. */
  protected readonly searchType = signal<string>('');
  /** FINAL_CONFIRM: '' = tất cả, 0 mới, 1 duyệt, 2 từ chối. */
  protected readonly searchInterview = signal<string>('');
  protected readonly searchPeriod = signal<Date | null>(null);

  protected readonly rows = signal<RecEmployeeRow[]>([]);
  protected readonly loading = signal(false);
  protected readonly quickFilter = signal('');
  protected readonly pageIndex = signal(1);
  protected readonly pageSize = signal(TABLE_DEFAULT_PAGE_SIZE);
  protected readonly viewRows = computed(() => quickFilterRows(this.rows(), this.quickFilter()));

  protected readonly detailNo = signal<string | null>(null);
  protected readonly detailName = signal<string | undefined>(undefined);
  protected readonly affirmNo = signal<string | null>(null);

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    this.codeService
      .getCodeList(REC_CODE.finalEdu)
      .then((list) => this.eduOptions.set(list ?? []))
      .catch(() => this.eduOptions.set([]));
    await this.search();
  }

  protected optionLabel(opt: SyCodeOption): string {
    return opt.codeName || opt.nameVi || opt.codeNo;
  }

  protected async search(): Promise<void> {
    this.loading.set(true);
    try {
      const period = this.searchPeriod();
      const list = await this.service.getResumeSearchList({
        key: this.searchKey(),
        oldCompany: this.searchCompany(),
        empTelphone: this.searchTelphone(),
        finalEduCode: this.searchEdu() ?? undefined,
        eqOrMore: this.searchEqOrMore(),
        concount: this.searchConcount(),
        type: this.searchType(),
        interview: this.searchInterview(),
        interviewPeriod: period ? formatDate(period, 'dd/MM/yyyy', 'en-US') : undefined,
      });
      this.rows.set(list ?? []);
      this.pageIndex.set(1);
    } catch {
      this.rows.set([]);
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.loading.set(false);
    }
  }

  /** Nhãn trạng thái REC_TYPE (c:choose bản cũ). */
  protected typeLabel(recType?: string): string {
    switch (String(recType ?? '')) {
      case '0':
        return this.i18n.t('hr.hrm.empinfo.resume.new', 'Hồ sơ mới');
      case '1':
        return this.i18n.t('hr.hrm.empinfo.anpaimianshi', 'Sắp xếp phỏng vấn');
      case '2':
        return this.i18n.t('hr.hrm.empinfo.beiyong', 'Lưu trữ');
      case '3':
        return this.i18n.t('hr.hrm.empinfo.mianshiyufou', 'Phỏng vấn');
      default:
        return '';
    }
  }

  protected openDetail(row: RecEmployeeRow): void {
    this.detailName.set(row.empName);
    this.detailNo.set(row.recEmployeeNo);
  }

  /** changeURL_view bản cũ: chưa có REC_INTERVIEW_NO thì báo "Chưa phỏng vấn". */
  protected openAffirm(row: RecEmployeeRow): void {
    if (!row.recInterviewNo) {
      this.message.error(this.i18n.t('hrm.resumeSearch.weimianshi.k', 'Chưa phỏng vấn'));
      return;
    }
    this.affirmNo.set(row.recInterviewNo);
  }
}
