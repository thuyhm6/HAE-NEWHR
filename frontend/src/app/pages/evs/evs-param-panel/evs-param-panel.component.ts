import { CommonModule } from '@angular/common';
import { Component, OnInit, WritableSignal, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTabsModule } from 'ng-zorro-antd/tabs';

import { I18nService } from '../../../i18n/i18n.service';
import { EvsCommonService } from '../shared/evs-common.service';
import {
  EvsAffirmRule,
  EvsGrade,
  EvsParamObject,
  EvsParamPanelService,
  EvsParamRow,
  EvsResumeOption,
  ParamActionResponse,
  SyCodeOption,
} from './evs-param-panel.service';

import { TABLE_PAGE_SIZE_OPTIONS, TABLE_DEFAULT_PAGE_SIZE } from '../../../core/config/table-pagination.config';
import { QuickFilterComponent } from '../../../shared/quick-filter/quick-filter.component';
import { quickFilterRows } from '../../../shared/ess-list-utils';
const GRADE_TYPE_PARENT = '14015137';
const GRADE_PARENT = '14015161';
const START_STEP_PARENT = '14015351';
const AFFIRM_STEP_PARENT = '14015060';
const RULE_ID_PARENT = '14015172';

type ParamType = 'ITEM' | 'LIST' | 'GROUP' | 'FAMILY';
/** 7 tab của trang (thứ tự như viewEvsParamPanel.jsp; tab TARGET bản cũ đã bị ẩn). */
export type ParamTab = 'grade' | ParamType | 'object' | 'affirm';
type AnyRow = { seq?: string };

/**
 * Tiêu chuẩn đánh giá (viewEvsParamPanel) - port lại từ
 * viewEvsParamPanel.jsp / viewEvsParamInfoList.jsp. Sửa trực tiếp trên lưới (ô đã sửa đánh dấu
 * "modify" như modifyFlag bản cũ), Lưu hàng loạt theo tab, tick chọn để Xóa; Thêm mở modal.
 */
@Component({
  selector: 'app-evs-param-panel',
  standalone: true,
  imports: [
    QuickFilterComponent,
    CommonModule,
    FormsModule,
    NzButtonModule,
    NzCheckboxModule,
    NzGridModule,
    NzIconModule,
    NzInputModule,
    NzInputNumberModule,
    NzModalModule,
    NzSelectModule,
    NzTableModule,
    NzTabsModule,
  ],
  templateUrl: './evs-param-panel.component.html',
  styleUrl: './evs-param-panel.component.scss',
})
export class EvsParamPanelComponent implements OnInit {
  /** Danh sách số dòng/trang dùng chung - core/config/table-pagination.config.ts */
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;

  private readonly service = inject(EvsParamPanelService);
  private readonly common = inject(EvsCommonService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  private readonly route = inject(ActivatedRoute);
  protected readonly i18n = inject(I18nService);

  private evsType = '';

  protected readonly resumeOptions = signal<EvsResumeOption[]>([]);
  protected readonly searchResumeSeq = signal<string | null>(null);
  /** Đợt đã kết thúc (ACTIVITY = 4): JSP cũ ẩn Thêm/Xóa/Lưu - ở đây ẩn Thêm mới/Xóa và khóa sửa. */
  protected readonly resumeClosed = computed(
    () => this.resumeOptions().find((r) => r.seq === this.searchResumeSeq())?.activity === '4',
  );
  protected readonly activeTabIndex = signal(0);

  protected readonly gradeTypeOptions = signal<SyCodeOption[]>([]);
  protected readonly gradeOptions = signal<SyCodeOption[]>([]);
  protected readonly startStepOptions = signal<SyCodeOption[]>([]);
  protected readonly affirmStepOptions = signal<SyCodeOption[]>([]);
  protected readonly ruleIdOptions = signal<SyCodeOption[]>([]);
  protected readonly formulaOptions = signal<SyCodeOption[]>([]);
  protected readonly groupOptions = signal<SyCodeOption[]>([]);

  protected readonly gradeRows = signal<EvsGrade[]>([]);

  /** Lọc nhanh trên dữ liệu đã tải. */
  protected readonly quickFilter = signal('');
  protected readonly filteredGradeRows = computed(() => quickFilterRows(this.gradeRows(), this.quickFilter()));
  protected readonly itemRows = signal<EvsParamRow[]>([]);
  protected readonly filteredItemRows = computed(() => quickFilterRows(this.itemRows(), this.quickFilter()));
  protected readonly objectRows = signal<EvsParamObject[]>([]);
  protected readonly filteredObjectRows = computed(() => quickFilterRows(this.objectRows(), this.quickFilter()));
  protected readonly listRows = signal<EvsParamRow[]>([]);
  protected readonly filteredListRows = computed(() => quickFilterRows(this.listRows(), this.quickFilter()));
  protected readonly groupRows = signal<EvsParamRow[]>([]);
  protected readonly filteredGroupRows = computed(() => quickFilterRows(this.groupRows(), this.quickFilter()));
  protected readonly familyRows = signal<EvsParamRow[]>([]);
  protected readonly filteredFamilyRows = computed(() => quickFilterRows(this.familyRows(), this.quickFilter()));
  protected readonly affirmRows = signal<EvsAffirmRule[]>([]);
  protected readonly filteredAffirmRows = computed(() => quickFilterRows(this.affirmRows(), this.quickFilter()));
  protected readonly tabLoading = signal(false);

  // ── Sửa trực tiếp trên lưới: khóa "tab|seq" ──
  /** Dòng đã sửa chưa lưu (modifyFlag = "modify" bản cũ). */
  protected readonly modifiedKeys = signal<Set<string>>(new Set());
  /** Dòng được tick để xóa (checkbox evsParamsbox bản cũ). */
  protected readonly checkedKeys = signal<Set<string>>(new Set());
  protected readonly savingTab = signal<ParamTab | null>(null);

  // ── Modal: Cấp đánh giá ──
  protected readonly gradeModalVisible = signal(false);
  protected readonly gradeSaving = signal(false);
  protected readonly formGradeSeq = signal('');
  protected readonly formEvsType = signal<string | null>(null);
  protected readonly formEvsGrade = signal<string | null>(null);
  protected readonly formIsInclude = signal(false);
  protected readonly formStartScore = signal<number | null>(null);
  protected readonly formEndScore = signal<number | null>(null);
  protected readonly formScore = signal<number | null>(null);
  protected readonly formGradeRemark = signal('');

  // ── Modal: Param dùng chung (item/list/group/family) ──
  protected readonly paramModalVisible = signal(false);
  protected readonly paramSaving = signal(false);
  protected readonly paramCurrentType = signal<ParamType>('ITEM');
  protected readonly formParamSeq = signal('');
  protected readonly formParamCodeNo = signal('');
  protected readonly formParamCodeName = signal('');
  protected readonly formParamFormula = signal<string | null>(null);
  protected readonly formParamStartStep = signal<string | null>(null);
  protected readonly formParamEvsScore = signal<number | null>(null);

  // ── Modal: Đối tượng đánh giá ──
  protected readonly objectModalVisible = signal(false);
  protected readonly objectSaving = signal(false);
  protected readonly formObjectSeq = signal('');
  protected readonly formObjectCodeNo = signal('');
  protected readonly formObjectCodeName = signal('');
  protected readonly formObjectIsInclude = signal(false);
  protected readonly formObjectEvsGrade = signal<string | null>(null);
  protected readonly formObjectFormula = signal<string | null>(null);

  // ── Modal: Người đánh giá ──
  protected readonly affirmModalVisible = signal(false);
  protected readonly affirmSaving = signal(false);
  protected readonly formAffirmSeq = signal('');
  protected readonly formAffirmStep = signal<string | null>(null);
  protected readonly formAffirmGroup = signal<string | null>(null);
  protected readonly formAffirmRuleId = signal<string | null>(null);

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
    this.evsType = this.route.snapshot.queryParamMap.get('evsType') || '';
    try {
      const [gradeTypeList, gradeList, startStepList, affirmStepList, ruleIdList, formulaList] = await Promise.all([
        this.service.getCodeList(GRADE_TYPE_PARENT),
        this.service.getCodeList(GRADE_PARENT),
        this.service.getCodeList(START_STEP_PARENT),
        this.service.getCodeList(AFFIRM_STEP_PARENT),
        this.service.getCodeList(RULE_ID_PARENT),
        this.service.getFormulaOptions(),
      ]);
      this.gradeTypeOptions.set(gradeTypeList);
      this.gradeOptions.set(gradeList);
      this.startStepOptions.set(startStepList);
      this.affirmStepOptions.set(affirmStepList);
      this.ruleIdOptions.set(ruleIdList);
      this.formulaOptions.set(formulaList);

      const resumeList = await this.service.getResumeOptions(this.evsType);
      this.resumeOptions.set(resumeList);
      if (resumeList.length) {
        this.searchResumeSeq.set(this.common.pickResumeSeq(resumeList));
        await this.search();
      }
    } catch {
      // im lặng bỏ qua - danh sách tùy chọn trống không chặn chức năng chính
    }
  }

  formulaName(codeNo?: string): string {
    if (!codeNo) return '';
    return this.formulaOptions().find((o) => o.codeNo === codeNo)?.codeName || codeNo;
  }

  onResumeChange(seq: string | null): void {
    this.searchResumeSeq.set(seq);
    this.common.rememberResumeSeq(seq);
    this.search();
  }

  async search(): Promise<void> {
    const resumeSeq = this.searchResumeSeq();
    if (!resumeSeq) return;
    this.modifiedKeys.set(new Set());
    this.checkedKeys.set(new Set());
    this.tabLoading.set(true);
    try {
      const [grade, item, object, list, group, family, affirm, groupOpts] = await Promise.all([
        this.service.getGradeList(resumeSeq, this.evsType),
        this.service.getParamList(resumeSeq, 'ITEM', this.evsType),
        this.service.getParamObjectList(resumeSeq, this.evsType),
        this.service.getParamList(resumeSeq, 'LIST', this.evsType),
        this.service.getParamList(resumeSeq, 'GROUP', this.evsType),
        this.service.getParamList(resumeSeq, 'FAMILY', this.evsType),
        this.service.getAffirmRuleList(resumeSeq),
        this.service.getGroupOptions(resumeSeq),
      ]);
      this.gradeRows.set(grade);
      this.itemRows.set(item);
      this.objectRows.set(object);
      this.listRows.set(list);
      this.groupRows.set(group);
      this.familyRows.set(family);
      this.affirmRows.set(affirm);
      this.groupOptions.set(groupOpts);
    } catch {
      this.message.error(this.i18n.t('common.loadError', 'Lỗi tải dữ liệu'));
    } finally {
      this.tabLoading.set(false);
    }
  }

  // ── Cấp đánh giá ──
  openGradeAddModal(): void {
    this.formGradeSeq.set('');
    this.formEvsType.set(null);
    this.formEvsGrade.set(null);
    this.formIsInclude.set(false);
    this.formStartScore.set(null);
    this.formEndScore.set(null);
    this.formScore.set(null);
    this.formGradeRemark.set('');
    this.gradeModalVisible.set(true);
  }

  async saveGrade(): Promise<void> {
    const resumeSeq = this.searchResumeSeq();
    if (!resumeSeq) return;
    this.gradeSaving.set(true);
    try {
      await this.service.saveGrade([{
        seq: this.formGradeSeq() || undefined,
        resumeSeq,
        evsType: this.formEvsType() ?? undefined,
        evsGrade: this.formEvsGrade() ?? undefined,
        isInclude: this.formIsInclude() ? '1' : '0',
        startScore: this.formStartScore() != null ? String(this.formStartScore()) : undefined,
        endScore: this.formEndScore() != null ? String(this.formEndScore()) : undefined,
        score: this.formScore() != null ? String(this.formScore()) : undefined,
        remark: this.formGradeRemark() || undefined,
      }]);
      this.gradeModalVisible.set(false);
      await this.reloadTab('grade');
    } catch {
      this.message.error(this.i18n.t('evsParam.js.saveError', 'Lỗi khi lưu dữ liệu. Vui lòng thử lại.'));
    } finally {
      this.gradeSaving.set(false);
    }
  }

  // ── Param dùng chung (item/list/group/family) ──
  private paramRowsSignal(type: ParamType) {
    return type === 'ITEM' ? this.itemRows : type === 'LIST' ? this.listRows : type === 'GROUP' ? this.groupRows : this.familyRows;
  }

  openParamAddModal(type: ParamType): void {
    this.paramCurrentType.set(type);
    this.formParamSeq.set('');
    this.formParamCodeNo.set('');
    this.formParamCodeName.set('');
    this.formParamFormula.set(null);
    this.formParamStartStep.set(null);
    this.formParamEvsScore.set(null);
    this.paramModalVisible.set(true);
  }

  async saveParam(): Promise<void> {
    const resumeSeq = this.searchResumeSeq();
    const codeNo = this.formParamCodeNo().trim();
    if (!resumeSeq || !codeNo) return;
    this.paramSaving.set(true);
    try {
      await this.service.saveParam([{
        seq: this.formParamSeq() || undefined,
        resumeSeq,
        paramType: this.paramCurrentType(),
        evsType: this.evsType,
        codeNo,
        codeName: this.formParamCodeName().trim() || undefined,
        formula: this.formParamFormula() ?? undefined,
        startStep: this.formParamStartStep() ?? undefined,
        evsScore: this.formParamEvsScore() != null ? String(this.formParamEvsScore()) : undefined,
      }]);
      this.paramModalVisible.set(false);
      await this.reloadTab(this.paramCurrentType());
    } catch {
      this.message.error(this.i18n.t('evsParam.js.saveError', 'Lỗi khi lưu dữ liệu. Vui lòng thử lại.'));
    } finally {
      this.paramSaving.set(false);
    }
  }

  // ── Đối tượng đánh giá ──
  openObjectAddModal(): void {
    this.formObjectSeq.set('');
    this.formObjectCodeNo.set('');
    this.formObjectCodeName.set('');
    this.formObjectIsInclude.set(false);
    this.formObjectEvsGrade.set(null);
    this.formObjectFormula.set(null);
    this.objectModalVisible.set(true);
  }

  async saveObject(): Promise<void> {
    const resumeSeq = this.searchResumeSeq();
    const codeNo = this.formObjectCodeNo().trim();
    if (!resumeSeq || !codeNo) return;
    this.objectSaving.set(true);
    try {
      await this.service.saveParamObject([{
        seq: this.formObjectSeq() || undefined,
        resumeSeq,
        codeNo,
        codeName: this.formObjectCodeName().trim() || undefined,
        isInclude: this.formObjectIsInclude() ? '1' : '0',
        evsGrade: this.formObjectEvsGrade() ?? undefined,
        formula: this.formObjectFormula() ?? undefined,
      }]);
      this.objectModalVisible.set(false);
      await this.reloadTab('object');
    } catch {
      this.message.error(this.i18n.t('evsParam.js.saveError', 'Lỗi khi lưu dữ liệu. Vui lòng thử lại.'));
    } finally {
      this.objectSaving.set(false);
    }
  }

  // ── Người đánh giá ──
  openAffirmAddModal(): void {
    this.formAffirmSeq.set('');
    this.formAffirmStep.set(null);
    this.formAffirmGroup.set(null);
    this.formAffirmRuleId.set(null);
    this.affirmModalVisible.set(true);
  }

  async saveAffirm(): Promise<void> {
    const resumeSeq = this.searchResumeSeq();
    if (!resumeSeq) return;
    this.affirmSaving.set(true);
    try {
      await this.service.saveAffirmRule([{
        seq: this.formAffirmSeq() || undefined,
        resumeSeq,
        evsStep: this.formAffirmStep() ?? undefined,
        evsGroup: this.formAffirmGroup() ?? undefined,
        ruleId: this.formAffirmRuleId() ?? undefined,
      }]);
      this.affirmModalVisible.set(false);
      await this.reloadTab('affirm');
    } catch {
      this.message.error(this.i18n.t('evsParam.js.saveError', 'Lỗi khi lưu dữ liệu. Vui lòng thử lại.'));
    } finally {
      this.affirmSaving.set(false);
    }
  }

  // ── Sửa trực tiếp / Lưu / Xóa theo tab ──────────────────────────────────

  private rowsOf(tab: ParamTab): WritableSignal<AnyRow[]> {
    const map: Record<ParamTab, WritableSignal<AnyRow[]>> = {
      grade: this.gradeRows as WritableSignal<AnyRow[]>,
      ITEM: this.itemRows as WritableSignal<AnyRow[]>,
      object: this.objectRows as WritableSignal<AnyRow[]>,
      LIST: this.listRows as WritableSignal<AnyRow[]>,
      GROUP: this.groupRows as WritableSignal<AnyRow[]>,
      FAMILY: this.familyRows as WritableSignal<AnyRow[]>,
      affirm: this.affirmRows as WritableSignal<AnyRow[]>,
    };
    return map[tab];
  }

  private key(tab: ParamTab, row: AnyRow): string {
    return tab + '|' + (row.seq ?? '');
  }

  private clearTabKeys(tab: ParamTab): void {
    const prefix = tab + '|';
    this.modifiedKeys.set(new Set([...this.modifiedKeys()].filter((k) => !k.startsWith(prefix))));
    this.checkedKeys.set(new Set([...this.checkedKeys()].filter((k) => !k.startsWith(prefix))));
  }

  private async reloadTab(tab: ParamTab): Promise<void> {
    const resumeSeq = this.searchResumeSeq();
    if (!resumeSeq) return;
    this.clearTabKeys(tab);
    switch (tab) {
      case 'grade':
        this.gradeRows.set(await this.service.getGradeList(resumeSeq, this.evsType));
        break;
      case 'object':
        this.objectRows.set(await this.service.getParamObjectList(resumeSeq, this.evsType));
        break;
      case 'affirm':
        this.affirmRows.set(await this.service.getAffirmRuleList(resumeSeq));
        break;
      default:
        this.rowsOf(tab).set(await this.service.getParamList(resumeSeq, tab, this.evsType));
    }
  }

  isModified(tab: ParamTab, row: AnyRow): boolean {
    return this.modifiedKeys().has(this.key(tab, row));
  }

  /** Cập nhật 1 ô và đánh dấu dòng đã sửa. */
  patchRow(tab: ParamTab, row: AnyRow, patch: Record<string, unknown>): void {
    if (this.resumeClosed()) return;
    this.rowsOf(tab).update((list) => list.map((r) => (r.seq === row.seq ? { ...r, ...patch } : r)));
    const set = new Set(this.modifiedKeys());
    set.add(this.key(tab, row));
    this.modifiedKeys.set(set);
  }

  /** Giá trị ô số: rỗng/không hợp lệ -> undefined (bản cũ: NaN -> 0). */
  numStr(v: number | null): string {
    return v == null || isNaN(Number(v)) ? '0' : String(v);
  }

  isChecked(tab: ParamTab, row: AnyRow): boolean {
    return this.checkedKeys().has(this.key(tab, row));
  }

  setChecked(tab: ParamTab, row: AnyRow, checked: boolean): void {
    const set = new Set(this.checkedKeys());
    if (checked) set.add(this.key(tab, row));
    else set.delete(this.key(tab, row));
    this.checkedKeys.set(set);
  }

  allChecked(tab: ParamTab): boolean {
    const rows = quickFilterRows<object>(this.rowsOf(tab)(), this.quickFilter());
    return rows.length > 0 && rows.every((r) => this.isChecked(tab, r));
  }

  someChecked(tab: ParamTab): boolean {
    const rows = quickFilterRows<object>(this.rowsOf(tab)(), this.quickFilter());
    return rows.some((r) => this.isChecked(tab, r)) && !this.allChecked(tab);
  }

  setAllChecked(tab: ParamTab, checked: boolean): void {
    const set = new Set(this.checkedKeys());
    for (const r of quickFilterRows<object>(this.rowsOf(tab)(), this.quickFilter())) {
      if (checked) set.add(this.key(tab, r));
      else set.delete(this.key(tab, r));
    }
    this.checkedKeys.set(set);
  }

  private showResult(res: ParamActionResponse | null | undefined, okKey: string, okText: string): boolean {
    if (res && res.success === false) {
      this.message.error(res.message || this.i18n.t(res.messageKey || 'evsParam.js.saveError', 'Lỗi khi lưu dữ liệu. Vui lòng thử lại.'));
      return false;
    }
    this.message.success(this.i18n.t(res?.messageKey || okKey, okText));
    return true;
  }

  /** Nút Lưu của tab - viewEvsParamInfoList_save bản cũ: chỉ gửi các dòng đã sửa. */
  saveTab(tab: ParamTab): void {
    const rows = this.rowsOf(tab)().filter((r) => this.isModified(tab, r));
    if (!rows.length) {
      this.message.info(this.i18n.t('ess.message.NO_NEED_TO_SAVE_DATA', 'Không có dữ liệu cần lưu'));
      return;
    }
    if (['ITEM', 'LIST', 'GROUP', 'FAMILY', 'object'].includes(tab)
      && rows.some((r) => !String((r as EvsParamRow).codeNo ?? '').trim())) {
      this.message.warning(this.i18n.t('evsParam.js.codeRequired', 'Vui lòng nhập Mã.'));
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('ess.message.confirm_sava', 'Bạn có chắc muốn lưu không?'),
      nzOnOk: async () => {
        this.savingTab.set(tab);
        try {
          let res: ParamActionResponse;
          switch (tab) {
            case 'grade':
              res = await this.service.saveGrade(rows as EvsGrade[]);
              break;
            case 'object':
              res = await this.service.saveParamObject(rows as EvsParamObject[]);
              break;
            case 'affirm':
              res = await this.service.saveAffirmRule(rows as EvsAffirmRule[]);
              break;
            default:
              res = await this.service.saveParam(
                (rows as EvsParamRow[]).map((r) => ({ ...r, paramType: tab, evsType: r.evsType ?? this.evsType })),
              );
          }
          if (this.showResult(res, 'alert.message.add_success', 'Lưu thành công!')) {
            await this.reloadTab(tab);
          }
        } catch {
          this.message.error(this.i18n.t('evsParam.js.saveError', 'Lỗi khi lưu dữ liệu. Vui lòng thử lại.'));
        } finally {
          this.savingTab.set(null);
        }
      },
    });
  }

  /** Nút Xóa của tab - deleteParamInfo(currentIndex) bản cũ: xóa các dòng đã tick. */
  deleteTab(tab: ParamTab): void {
    const seqs = this.rowsOf(tab)()
      .filter((r) => this.isChecked(tab, r) && r.seq)
      .map((r) => r.seq!);
    if (!seqs.length) {
      this.message.info(this.i18n.t('org.title.SELECT_DELETEDATA', 'Vui lòng chọn dữ liệu cần xóa'));
      return;
    }
    this.modal.confirm({
      nzTitle: this.i18n.t('button.delete.sure', 'Bạn có chắc muốn xóa?'),
      nzOkDanger: true,
      nzOnOk: async () => {
        try {
          let res: ParamActionResponse;
          switch (tab) {
            case 'grade':
              res = await this.service.deleteGrade(seqs);
              break;
            case 'object':
              res = await this.service.deleteParamObject(seqs);
              break;
            case 'affirm':
              res = await this.service.deleteAffirmRule(seqs);
              break;
            default:
              res = await this.service.deleteParam(seqs);
          }
          if (this.showResult(res, 'alert.message.delete_success', 'Xóa thành công!')) {
            await this.reloadTab(tab);
          }
        } catch {
          this.message.error(this.i18n.t('alert.message.delete_fail', 'Xóa thất bại!'));
        }
      },
    });
  }
}
