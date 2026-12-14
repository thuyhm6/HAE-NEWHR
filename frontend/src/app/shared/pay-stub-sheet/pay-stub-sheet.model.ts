/**
 * Dữ liệu 1 phiếu lương - khớp PaPayStubDto (backend) dùng chung cho
 * /pa/workManagement/payStub và /pa/salary/viewPaMonthPersonInfoEssList.
 */
export interface PayStubSheetItem {
  itemType?: number;
  itemNo?: string;
  itemName?: string;
  itemValue?: number;
  itemParam?: string;
  remark?: string;
}

export interface PayStubSheetAccount {
  accountType?: string;
  accountNo?: string;
}

export interface PayStubSheetVac {
  totVacCnt?: number;
  lastYearVac?: number;
  addVac?: number;
  useVacCnt?: number;
  useVac?: number;
  affirmUseVac?: number;
}

export interface PayStubSheetRate {
  paramItemNo?: string;
  itemValue?: string;
}

export interface PayStubSheetOther {
  returnValue?: number;
  remark?: string;
}

export interface PayStubSheetData {
  payScheduleNo?: string;
  payDate?: string;
  payDateText?: string;
  personId?: string;
  empId?: string;
  localName?: string;
  deptName?: string;
  empTypeCode?: string;
  empTypeName?: string;
  postFamilyName?: string;
  postGradeName?: string;
  positionName?: string;
  empOfficeName?: string;
  nationalityCode?: string;
  realWages?: number | null;
  probationDays?: number;
  regularDays?: number;
  workScheduleHours?: number;
  probationHours?: number;
  regularHours?: number;
  basicSalary?: number;
  wormenHours?: number;
  longAttendanceMonths?: number;
  payStubItems?: PayStubSheetItem[];
  accounts?: PayStubSheetAccount[];
  vacInfos?: PayStubSheetVac[];
  insuranceRates?: PayStubSheetRate[];
  inputItems?: PayStubSheetOther[];
}

/**
 * admin: giống payStub.jsp (quản lý xem nhiều nhân viên).
 * ess:   giống viewPaMonthPersonInfoEssList.jsp (nhân viên tự xem).
 * Hai JSP gần như giống nhau, chỉ khác vài cách tính/nhãn - xem PayStubSheetComponent.
 */
export type PayStubSheetMode = 'admin' | 'ess';
