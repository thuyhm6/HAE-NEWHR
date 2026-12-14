import { CommonModule } from '@angular/common';
import { Component, ViewEncapsulation, computed, inject, input } from '@angular/core';

import { I18nService } from '../../i18n/i18n.service';
import { PAY_STUB_SHEET_CSS } from './pay-stub-sheet.styles';
import { PayStubSheetData, PayStubSheetItem, PayStubSheetMode } from './pay-stub-sheet.model';

/** Kỳ lương thưởng Tết (dự án cũ hardcode PAY_SCHEDULE_NO trong JSP). */
const BONUS_SCHEDULES = ['136', '151', '163', '179', '192', '205', '218'];
/** Kỳ thưởng Tết tính theo ngày (thêm cột "Số ngày tiêu chuẩn trong năm"). */
const BONUS_DAY_SCHEDULES = ['163', '179', '192', '205', '218'];
/** Kỳ lương có ghi chú "Không bao gồm Lương nghỉ phép năm" ở dòng H. */
const EXCLUDE_LEAVE_SCHEDULE = '137';
/** Quốc tịch không hiển thị cột/ dòng thưởng Tết bổ sung. */
const NATIONALITY_HIDE_BONUS = '872';
/** Thưởng Tết (2) - giá trị cố định như JSP cũ. */
const TET_BONUS_2 = 500000;
/** Loại nhân viên có lương cơ bản (540000) hiển thị = giá trị / 0.8. */
const EMP_TYPE_DIV_08 = '10416';

/** B - Tổng tăng ca: các item ITEM_TYPE=5 được cộng (chỉ payStub.jsp; ESS cộng tất cả ITEM_TYPE=5). */
const OT_ITEMS = [
  '500005', '500006', '500007', '500008', '500009', '500010', '500011', '500012', '500013', '500014',
  '500036', '500037', '500038', '500039', '500015', '500016', '500017', '500018', '90000528', '90000530', '90000529',
];
/** C - Số giờ làm đêm: ITEM_TYPE=1 (giờ) và ITEM_TYPE=2 (tiền). */
const NIGHT_HOUR_ITEMS = ['500128', '500129'];
const NIGHT_MONEY_ITEMS = ['570101', '570102'];
/** D - Tổng các khoản phụ cấp (ITEM_TYPE=2). payStub.jsp có thêm 570040. */
const ALLOWANCE_ITEMS = [
  '570001', '570003', '90000477', '90000484', '570005', '570096', '570008', '90000791', '90000798', '90000516',
  '570097', '570095', '570100', '540014', '90000539', '90000546', '90000552', '570004',
];
const ALLOWANCE_ITEMS_ADMIN_EXTRA = ['570040'];
/** Bảo hiểm (ITEM_TYPE=3) -> mã tham số tỷ lệ (getEmpInsuranceRate). */
const INSURANCE_RATE_MAP: Record<string, string> = {
  '570057': '540065',
  '570058': '540066',
  '570059': '540067',
  '570061': '540068',
  '570062': '540069',
  '570063': '540070',
};

interface DetailRow {
  name?: string;
  hours?: string;
  money?: number | null;
}

interface SheetView {
  isBonus: boolean;
  showBonusExtra: boolean;
  bonusByDay: boolean;
  // Thưởng Tết
  contractItems: PayStubSheetItem[];
  contractTotal: number;
  bonusDays?: PayStubSheetItem;
  bonusStdDays?: PayStubSheetItem;
  bonusAmount?: PayStubSheetItem;
  bonusDeduct?: PayStubSheetItem;
  bonusNet?: PayStubSheetItem;
  // Lương tháng
  vacRows: { total: number; used: number; remain: number }[];
  standardRows: { name?: string; value: number }[];
  standardTotal: number;
  stdDays?: PayStubSheetItem;
  stdHoursText: string;
  aHours: string;
  bHours: string;
  bMoney: number;
  bRows: DetailRow[];
  cHours: string;
  cMoney: number;
  cRows: DetailRow[];
  dMoney: number;
  dRows: DetailRow[];
  eMoney: number;
  fMoney: number;
  fType7Rows: PayStubSheetItem[];
  fType3Rows: { name: string; value?: number }[];
  gRows: PayStubSheetItem[];
  excludeLeave: boolean;
  leaveDays?: PayStubSheetItem;
  leaveMoney?: PayStubSheetItem;
}

/**
 * Phiếu lương - port giao diện payStub.jsp & viewPaMonthPersonInfoEssList.jsp
 * (dự án cũ) gồm các mục I–VI và các dòng A–H. Dùng chung cho 2 màn hình:
 * PayStubComponent (mode=admin) và PaMonthPersonInfoEssComponent (mode=ess).
 * ViewEncapsulation.None để CSS (PAY_STUB_SHEET_CSS) dùng lại y nguyên khi in.
 */
@Component({
  selector: 'app-pay-stub-sheet',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './pay-stub-sheet.component.html',
  styles: [PAY_STUB_SHEET_CSS],
  encapsulation: ViewEncapsulation.None,
})
export class PayStubSheetComponent {
  protected readonly i18n = inject(I18nService);

  readonly stub = input.required<PayStubSheetData>();
  readonly mode = input<PayStubSheetMode>('admin');

  protected readonly view = computed<SheetView>(() => this.buildView(this.stub(), this.mode()));

  // ── Định dạng ──────────────────────────────────────────────────────────────

  /** Giống <fmt:formatNumber pattern="#,##0" />. */
  protected money(val: number | null | undefined): string {
    if (val === null || val === undefined || isNaN(Number(val))) return '';
    return Math.round(Number(val)).toLocaleString('en-US');
  }

  /** Giống ${value} / <fmt:formatNumber value=".."/> mặc định (tối đa 3 chữ số thập phân). */
  protected num(val: number | null | undefined): string {
    if (val === null || val === undefined || isNaN(Number(val))) return '';
    return Number(val).toLocaleString('en-US', { maximumFractionDigits: 3 });
  }

  // ── Dựng dữ liệu hiển thị ─────────────────────────────────────────────────

  private buildView(s: PayStubSheetData, mode: PayStubSheetMode): SheetView {
    const items = s.payStubItems ?? [];
    const scheduleNo = String(s.payScheduleNo ?? '');
    const find = (no: string) => items.find((i) => i.itemNo === no);
    const byType = (t: number) => items.filter((i) => i.itemType === t);
    const sum = (list: PayStubSheetItem[]) => list.reduce((acc, i) => acc + (Number(i.itemValue) || 0), 0);
    const isAdmin = mode === 'admin';

    const type1 = byType(1);
    const type2 = byType(2);
    const type3 = byType(3);
    const type4 = byType(4);
    const type5 = byType(5);
    const type6 = byType(6);
    const type7 = byType(7);

    // IV - hạng mục tiêu chuẩn (540000 của loại NV 10416 hiển thị /0.8)
    const standardRows = type4.map((i) => ({
      name: i.itemName,
      value: i.itemNo === '540000' && String(s.empTypeCode) === EMP_TYPE_DIV_08 ? (Number(i.itemValue) || 0) / 0.8 : Number(i.itemValue) || 0,
    }));

    // Thưởng Tết - mục II chỉ lấy item 570067
    const contractItems = type4.filter((i) => i.itemNo === '570067');

    // V - ngày công chuẩn
    const stdDays = find('500002');
    const stdHours = isAdmin ? (Number(stdDays?.itemValue) || 0) * 8 : s.workScheduleHours;

    // A - tổng giờ làm việc
    const aHours = isAdmin
      ? (Number(s.probationDays) || 0) * 8 + (Number(s.regularDays) || 0) * 8
      : (Number(s.probationHours) || 0) + (Number(s.regularHours) || 0);

    // B - tăng ca: tên/giờ (type 5) ghép dòng với tiền (type 6)
    const bHourItems = isAdmin ? type5.filter((i) => OT_ITEMS.includes(i.itemNo ?? '')) : type5;
    const bRows = this.zipRows(type5, type6);

    // C - làm đêm
    const cHourItems = type1.filter((i) => NIGHT_HOUR_ITEMS.includes(i.itemNo ?? ''));
    const cMoneyItems = type2.filter((i) => NIGHT_MONEY_ITEMS.includes(i.itemNo ?? ''));

    // D - phụ cấp
    const allowanceNos = isAdmin ? [...ALLOWANCE_ITEMS, ...ALLOWANCE_ITEMS_ADMIN_EXTRA] : ALLOWANCE_ITEMS;
    const dItems = type2.filter((i) => allowanceNos.includes(i.itemNo ?? ''));
    const dRows: DetailRow[] = dItems.map((i) => ({
      name: i.itemName,
      hours:
        i.itemNo === '570100'
          ? this.num((Number(s.wormenHours) || 0) / 60)
          : i.itemNo === '570004'
            ? this.num(s.longAttendanceMonths)
            : '',
      money: i.itemValue,
    }));

    // F - bảo hiểm kèm tỷ lệ
    const rates = s.insuranceRates ?? [];
    const fType3Rows = type3.map((i) => {
      const paramNo = INSURANCE_RATE_MAP[i.itemNo ?? ''];
      const rate = paramNo ? rates.find((r) => r.paramItemNo === paramNo) : undefined;
      return { name: [i.itemName, rate?.itemValue].filter((x) => x).join(' '), value: i.itemValue };
    });

    const vacRows = (s.vacInfos ?? []).map((v) => {
      const total = (Number(v.totVacCnt) || 0) + (Number(v.lastYearVac) || 0) + (Number(v.addVac) || 0);
      const used = (Number(v.useVac) || 0) + (Number(v.useVacCnt) || 0) + (Number(v.affirmUseVac) || 0);
      return { total, used, remain: total - used };
    });

    return {
      isBonus: BONUS_SCHEDULES.includes(scheduleNo),
      showBonusExtra: String(s.nationalityCode ?? '') !== NATIONALITY_HIDE_BONUS,
      bonusByDay: BONUS_DAY_SCHEDULES.includes(scheduleNo),
      contractItems,
      contractTotal: sum(contractItems),
      bonusDays: find('500001'),
      bonusStdDays: find('500002'),
      bonusAmount: find('570049'),
      bonusDeduct: find('570051'),
      bonusNet: find('570054'),
      vacRows,
      standardRows,
      standardTotal: standardRows.reduce((acc, r) => acc + r.value, 0),
      stdDays,
      stdHoursText: this.num(stdHours),
      aHours: this.num(aHours),
      bHours: isAdmin ? this.num(sum(bHourItems)) : this.money(sum(bHourItems)),
      bMoney: sum(type6),
      bRows,
      cHours: this.num(sum(cHourItems)),
      cMoney: sum(cMoneyItems),
      cRows: this.zipRows(cHourItems, cMoneyItems),
      dMoney: sum(dItems),
      dRows,
      eMoney: sum(type2.filter((i) => i.itemNo === '570049')) + sum(type7),
      fMoney: sum(type3) + sum(type7),
      fType7Rows: type7,
      fType3Rows,
      gRows: items.filter((i) => i.itemNo === '540016' || i.itemNo === '540015'),
      excludeLeave: scheduleNo === EXCLUDE_LEAVE_SCHEDULE,
      leaveDays: find('540012'),
      leaveMoney: find('570039'),
    };
  }

  /**
   * JSP cũ đặt 2 bảng cạnh nhau (trái: tên + giờ, phải: tiền) - ở đây ghép
   * thành từng dòng theo thứ tự để hiển thị trong 1 bảng.
   */
  private zipRows(hourItems: PayStubSheetItem[], moneyItems: PayStubSheetItem[]): DetailRow[] {
    const len = Math.max(hourItems.length, moneyItems.length);
    const rows: DetailRow[] = [];
    for (let i = 0; i < len; i++) {
      rows.push({
        name: hourItems[i]?.itemName,
        hours: hourItems[i] ? this.num(hourItems[i].itemValue) : '',
        money: moneyItems[i]?.itemValue ?? null,
      });
    }
    return rows;
  }

  protected readonly tetBonus2 = TET_BONUS_2;
}
