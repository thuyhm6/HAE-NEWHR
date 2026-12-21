import { CommonModule } from '@angular/common';
import { Component, DestroyRef, OnInit, inject, signal, computed } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { NzAlertModule } from 'ng-zorro-antd/alert';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzTreeNodeOptions } from 'ng-zorro-antd/core/tree';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzEmptyModule } from 'ng-zorro-antd/empty';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzSpinModule } from 'ng-zorro-antd/spin';

import { I18nService } from '../../../../i18n/i18n.service';
import { ArPersonalListService } from '../../../ess/ar-personal-list/ar-personal-list.service';
import { AttendanceExForBatchService, SyCodeOption } from '../../../ess/attendance-ex-for-batch/attendance-ex-for-batch.service';
import { buildDeptTree, formatDmy } from '../../contract/contract-info.util';
import {
  HCV_EMP_OFFICE_DEFAULT_CODE,
  HCV_EMP_OFFICE_PARENT_CODE,
  HCV_EMP_TYPE_PARENT_CODE,
  HCV_GRADE_PARENT_CODES,
  HaeCard,
  HaeCardFilter,
  HaeCardInfoListService,
} from './hae-card-info-list.service';
import { buildSqlMasterExportUrl } from '../../../../shared/ess-list-utils';
import { HaeCardSheetComponent } from './hae-card-sheet.component';
import { printHaeCards } from './hae-card-sheet.styles';
import { EmpSearchInputComponent } from '../../../../shared/emp-search-input/emp-search-input.component';
import { DeptTreeSelectComponent } from '../../../../shared/dept-tree-select/dept-tree-select.component';
import { QuickFilterComponent } from '../../../../shared/quick-filter/quick-filter.component';
import { quickFilterRows } from '../../../../shared/ess-list-utils';

/**
 * Thẻ nhân sự HAE (/hrm/empinfo/viewHAECardInfoList) - port lại từ
 * hrm/empinfo/viewHAECardInfoList.jsp (dự án Hanwha_HAE cũ).
 * - Lọc: mã/tên NV, ngày vào làm từ/đến, phòng ban (+ gồm phòng ban dưới), tình trạng làm việc
 *   (chọn nhiều, mặc định "Đang làm"), ngày thôi việc từ/đến, chức vụ, loại nhân viên.
 * - Bấm "Tra cứu" mới tải; mỗi nhân viên hiển thị 1 thẻ (khung 850px), "In" mở cửa sổ in mỗi thẻ 1 trang.
 * - "Xuất Excel" xuất thông tin cơ bản các thẻ ra .xlsx (SQL Master 359 như bản cũ).
 * - Backend giới hạn số thẻ (maxCards) để tránh trang quá nặng; vượt quá thì hiển thị cảnh báo.
 */
@Component({
  selector: 'app-hae-card-info-list',
  standalone: true,
  imports: [
    QuickFilterComponent,
    EmpSearchInputComponent,
    CommonModule,
    FormsModule,
    NzAlertModule,
    NzButtonModule,
    NzCardModule,
    NzDatePickerModule,
    NzEmptyModule,
    NzFormModule,
    NzGridModule,
    NzIconModule,
    NzInputModule,
    NzSelectModule,
    NzSpinModule,
    DeptTreeSelectComponent,
    HaeCardSheetComponent,
  ],
  templateUrl: './hae-card-info-list.component.html',
  styleUrl: './hae-card-info-list.component.scss',
})
export class HaeCardInfoListComponent implements OnInit {
  protected readonly i18n = inject(I18nService);
  private readonly service = inject(HaeCardInfoListService);
  private readonly deptService = inject(ArPersonalListService);
  private readonly codeService = inject(AttendanceExForBatchService);
  private readonly message = inject(NzMessageService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  // Bộ lọc
  protected readonly keyword = signal('');
  protected readonly joinDateFrom = signal<Date | null>(null);
  protected readonly joinDateTo = signal<Date | null>(null);
  protected readonly leftDateFrom = signal<Date | null>(null);
  protected readonly leftDateTo = signal<Date | null>(null);
  protected readonly selectedDeptCodes = signal<string[]>([]);
  protected readonly empOffices = signal<string[]>([HCV_EMP_OFFICE_DEFAULT_CODE]);
  protected readonly gradeNos = signal<string[]>([]);
  protected readonly empTypeCodes = signal<string[]>([]);

  // Danh mục
  protected readonly deptTreeNodes = signal<NzTreeNodeOptions[]>([]);
  protected readonly empOfficeOptions = signal<SyCodeOption[]>([]);
  protected readonly gradeOptions = signal<SyCodeOption[]>([]);
  protected readonly empTypeOptions = signal<SyCodeOption[]>([]);

  // Kết quả
  protected readonly loading = signal(false);
  protected readonly searched = signal(false);
  protected readonly cards = signal<HaeCard[]>([]);
  /** Lọc nhanh theo thông tin cơ bản của các thẻ đã tải (In cũng chỉ in các thẻ đang hiển thị). */
  protected readonly quickFilter = signal('');
  protected readonly filteredCards = computed(() => quickFilterRows(this.cards(), this.quickFilter()));
  protected readonly total = signal(0);
  protected readonly truncated = signal(false);
  protected readonly maxCards = signal(0);

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    try {
      const [depts, offices, types, ...grades] = await Promise.all([
        this.deptService.getAuthorizedDepartments(),
        this.codeService.getCodeList(HCV_EMP_OFFICE_PARENT_CODE),
        this.codeService.getCodeList(HCV_EMP_TYPE_PARENT_CODE),
        ...HCV_GRADE_PARENT_CODES.map((code) => this.codeService.getCodeList(code)),
      ]);
      this.deptTreeNodes.set(buildDeptTree(depts));
      this.empOfficeOptions.set(offices);
      this.empTypeOptions.set(types);
      this.gradeOptions.set(grades.flat());
    } catch {
      // Danh mục lỗi không chặn việc tra cứu chính.
    }
    // Mở từ Hồ sơ nhân viên (nút "Thẻ nhân sự" - /hrm/empinfo/viewPersonalInfo) kèm ?seach_KEY=<mã NV>:
    // điền sẵn ô Mã NV/Họ tên và tra cứu luôn như bản cũ. Tab tái sử dụng -> theo dõi đổi query.
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const key = params.get('seach_KEY');
      if (key && key !== this.keyword()) {
        this.keyword.set(key);
        void this.search();
      }
    });
  }

  protected codeLabel(opt: SyCodeOption): string {
    return opt.codeName || opt.nameVi || opt.codeNo;
  }

  private buildFilter(): HaeCardFilter {
    return {
      keyword: this.keyword().trim() || undefined,
      deptNos: this.selectedDeptCodes().join(',') || undefined,
      joinDateFrom: formatDmy(this.joinDateFrom()) || undefined,
      joinDateTo: formatDmy(this.joinDateTo()) || undefined,
      leftDateFrom: formatDmy(this.leftDateFrom()) || undefined,
      leftDateTo: formatDmy(this.leftDateTo()) || undefined,
      empOffices: this.empOffices().join(',') || undefined,
      gradeNos: this.gradeNos().join(',') || undefined,
      empTypeCodes: this.empTypeCodes().join(',') || undefined,
    };
  }

  async search(): Promise<void> {
    this.loading.set(true);
    try {
      const res = await this.service.getCards(this.buildFilter());
      this.cards.set(res.cards ?? []);
      this.total.set(res.total ?? 0);
      this.truncated.set(!!res.truncated);
      this.maxCards.set(res.maxCards ?? 0);
    } catch {
      this.cards.set([]);
      this.total.set(0);
      this.truncated.set(false);
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.searched.set(true);
      this.loading.set(false);
    }
  }

  protected truncatedMessage(): string {
    return this.i18n
      .t('hcv.msg.truncated', 'Có {0} nhân viên thỏa điều kiện, chỉ hiển thị {1} thẻ đầu tiên. Vui lòng thu hẹp điều kiện tìm kiếm.')
      .replace('{0}', String(this.total()))
      .replace('{1}', String(this.maxCards()));
  }

  print(): void {
    if (!this.filteredCards().length) {
      this.message.warning(this.i18n.t('common.noData', 'Không có dữ liệu'));
      return;
    }
    if (!printHaeCards('hcv-print-area')) {
      this.message.error(this.i18n.t('hcv.msg.popupBlocked', 'Trình duyệt đã chặn cửa sổ in, vui lòng cho phép popup.'));
    }
  }

  /**
   * Xuất Excel như bản cũ: submit form sang SQL Master 359 (downloadExcel ... SQL_SEQMEAN=359&CPNY=...).
   * Tham số = tên field form bỏ "seach_"; CPNY/CPNY_ID/ADMIN_ID do server lấy từ session.
   * Bản cũ chỉ chọn 1 phòng ban -> truyền phòng ban đầu tiên đã chọn.
   */
  protected exportUrl(): string {
    const f = this.buildFilter();
    return buildSqlMasterExportUrl('359', {
      KEY: f.keyword,
      EMP_ID: '',
      START_DATE_JOIN: f.joinDateFrom,
      END_DATE_JOIN: f.joinDateTo,
      DEPTNO: this.selectedDeptCodes().join(','),
      EMP_OFFICE: f.empOffices,
      START_DATE_LEFT: f.leftDateFrom,
      END_DATE_LEFT: f.leftDateTo,
      GRADE_NO: f.gradeNos,
      EMP_TYPE_CODE: f.empTypeCodes,
    });
  }
}
