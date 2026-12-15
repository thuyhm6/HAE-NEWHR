import { InfoSearchRow } from './info-search.service';

/**
 * Cấu hình 10 trang tra cứu thông tin nhân viên /hrm/empinfo/*Search (port các JSP cùng khuôn của dự án cũ:
 * emergencyAddressSearch, familySearch, experienceSearch, educationSearch, bidSearch, gradeSearch, addressSearch,
 * recognitionSearch, punishmentSearch, retireSearch). Mỗi trang = bộ lọc chung + bộ lọc riêng + cột bảng riêng.
 */
export type InfoSearchKind =
  | 'emergencyAddress'
  | 'family'
  | 'experience'
  | 'education'
  | 'bid'
  | 'grade'
  | 'address'
  | 'recognition'
  | 'punishment'
  | 'retire';

/** Bộ lọc riêng của trang (ngoài Mã NV/Họ tên, Phòng ban, Ngày vào làm, Nhóm NV, Chức vụ, Trạng thái...). */
export type InfoSearchExtraFilter =
  | 'mainLiaisonOffice'
  | 'typeCodes'
  | 'period'
  | 'finalDegree'
  | 'famName'
  | 'cpnyName'
  | 'position'
  | 'institutionName'
  | 'subject'
  | 'qualName'
  | 'qualLevel'
  | 'addressContent';

export type InfoSearchColType = 'text' | 'date' | 'check' | 'link' | 'wrap';

export interface InfoSearchColumn {
  key: keyof InfoSearchRow;
  titleKey: string;
  fallback: string;
  width: string;
  type?: InfoSearchColType;
  /** Hậu tố tiêu đề (bản cũ 2 cột tên trường/chuyên ngành dùng cùng 1 key, cột sau là tiếng Anh). */
  suffix?: string;
}

export interface LabelDef {
  key: string;
  fallback: string;
}

export interface InfoSearchConfig {
  kind: InfoSearchKind;
  /** Nhãn khoảng ngày vào làm (START_DATE~END_DATE bản cũ, mỗi JSP dùng key khác nhau). */
  dateStartedLabel: LabelDef;
  /** Các bộ lọc mã chung có trên trang (trang gradeSearch không có Công việc / Loại NV). */
  hasMainBusiness: boolean;
  hasEmpType: boolean;
  extras: InfoSearchExtraFilter[];
  /** Nhãn + SY_CODE cha của ô chọn mã riêng (typeCodes). */
  typeCodes?: LabelDef & { parentCode: string };
  /** Nhãn khoảng thời gian riêng (period); monthPicker = chọn tháng (học vấn lưu MM/YYYY). */
  period?: LabelDef & { monthPicker?: boolean };
  /** Có nút Bản mẫu + Import Excel (educationSearch, recognitionSearch, punishmentSearch). */
  importable: boolean;
  columns: InfoSearchColumn[];
}

/** SY_CODE cha của các bộ lọc chung (popup searchTanchu bản cũ). */
export const POST_FAMILY_PARENT = '14015812';
export const MAIN_BUSINESS_PARENT = '400098';
export const EMP_TYPE_PARENT = '13864';
export const EMP_OFFICE_PARENT = '15118';

const DATE_OF_AGENCY: LabelDef = { key: 'ess.empInfo.date_of_agency', fallback: 'Ngày vào làm' };
const DATE_STARTED: LabelDef = { key: 'hrm.empinfo.DATE_STARTED', fallback: 'Ngày vào làm' };
const PERIOD: LabelDef = { key: 'hrm.empinfo.Period', fallback: 'Thời gian' };

// Cột nhân viên dùng chung
const C_EMPID: InfoSearchColumn = { key: 'empId', titleKey: 'hrm.empinfo.empid', fallback: 'Mã nhân viên', width: '110px' };
const C_NAME: InfoSearchColumn = { key: 'localName', titleKey: 'hrm.empinfo.name', fallback: 'Họ tên', width: '170px', type: 'link' };
const C_DEPT: InfoSearchColumn = { key: 'deptName', titleKey: 'hrm.empinfo.ORG_NAME_LOCAL', fallback: 'Phòng ban', width: '200px' };
const C_GRADE: InfoSearchColumn = { key: 'postGradeName', titleKey: 'hrm.contract.Rank', fallback: 'Chức vụ', width: '130px' };
const C_EMP_TYPE: InfoSearchColumn = { key: 'empTypeName', titleKey: 'hrm.empinfo.EMP_TYPE_CODE_NAME', fallback: 'Loại nhân viên', width: '130px' };
const C_CARD: InfoSearchColumn = {
  key: 'personnelCardInquiry',
  titleKey: 'hrm.empinfo.Personnel_card_inquiry',
  fallback: 'Hiển thị HR card',
  width: '120px',
  type: 'check',
};

export const INFO_SEARCH_CONFIGS: Record<InfoSearchKind, InfoSearchConfig> = {
  // emergencyAddressSearch.jsp - Liên hệ khẩn cấp
  emergencyAddress: {
    kind: 'emergencyAddress',
    dateStartedLabel: DATE_OF_AGENCY,
    hasMainBusiness: true,
    hasEmpType: true,
    extras: ['mainLiaisonOffice', 'typeCodes'],
    typeCodes: { key: 'hrm.empinfo.FAM_TYPE_CODE_NAME', fallback: 'Quan hệ', parentCode: '1693' },
    importable: false,
    columns: [
      C_EMPID,
      { ...C_NAME, titleKey: 'hrm.empinfo.empname', fallback: 'Họ tên nhân viên' },
      C_DEPT,
      C_GRADE,
      { key: 'emerTypeName', titleKey: 'hrm.empinfo.FAM_TYPE_CODE_NAME', fallback: 'Quan hệ', width: '110px' },
      { key: 'emerName', titleKey: 'hrm.empinfo.EMERGENCY_NAME', fallback: 'Người liên hệ', width: '160px' },
      { key: 'mainLiaisonOffice', titleKey: 'hrm.empinfo.MAIN_CONTACT_AREA', fallback: 'Liên hệ chính', width: '110px', type: 'check' },
      { key: 'emerPhone', titleKey: 'hrm.empinfo.FAM_PHONE', fallback: 'Điện thoại', width: '130px' },
      { key: 'emerEmail', titleKey: 'hrm.empinfo.EMAIL', fallback: 'Email', width: '180px' },
      { key: 'emerAddress', titleKey: 'org.title.ADDRESS', fallback: 'Địa chỉ', width: '280px', type: 'wrap' },
    ],
  },
  // familySearch.jsp - Gia đình
  family: {
    kind: 'family',
    dateStartedLabel: { key: 'hrm.recruitManage.DATE_STARTED', fallback: 'Ngày vào làm' },
    hasMainBusiness: true,
    hasEmpType: true,
    extras: ['typeCodes', 'famName'],
    typeCodes: { key: 'hrm.empinfo.FAM_TYPE_CODE_NAME', fallback: 'Quan hệ', parentCode: '950' },
    importable: false,
    columns: [
      C_EMPID,
      { ...C_NAME, titleKey: 'inct.salesman.empName', fallback: 'Họ tên nhân viên' },
      C_DEPT,
      C_GRADE,
      { ...C_EMP_TYPE, titleKey: 'ess.infoApply.employee_type' },
      { key: 'sexName', titleKey: 'ess.empInfo.sexCode', fallback: 'Giới tính', width: '90px' },
      { key: 'dateStarted', titleKey: 'ess.empInfo.date_of_agency', fallback: 'Ngày vào làm', width: '110px', type: 'date' },
      { key: 'famTypeName', titleKey: 'hr.viewCondSql.title.GUANXI', fallback: 'Quan hệ', width: '110px' },
      { key: 'famName', titleKey: 'hrm.empinfo.family_name', fallback: 'Tên người thân', width: '170px' },
      { key: 'age', titleKey: 'hrm.empinfo.AGE', fallback: 'Độ tuổi', width: '80px' },
      { key: 'famBorndate', titleKey: 'hr.viewPersonalInfo.title.DOB', fallback: 'Ngày sinh', width: '110px', type: 'date' },
      { key: 'famFamilyPhone', titleKey: 'hrm.empinfo.FAM_FAMILY_PHONE', fallback: 'Điện thoại gia đình', width: '140px' },
      { key: 'famEducationName', titleKey: 'hrm.empinfo.DEGREE_CODE', fallback: 'Trình độ học vấn', width: '140px' },
      { key: 'famCompanyName', titleKey: 'hrm.empinfo.FAM_COMPANY_NAME', fallback: 'Đơn vị làm việc', width: '200px' },
    ],
  },
  // experienceSearch.jsp - Kinh nghiệm làm việc
  experience: {
    kind: 'experience',
    dateStartedLabel: DATE_OF_AGENCY,
    hasMainBusiness: true,
    hasEmpType: true,
    extras: ['period', 'cpnyName', 'position'],
    period: { key: 'pa.viewPaPaySchedule.QIJIAN.C', fallback: 'Thời gian' },
    importable: false,
    columns: [
      C_EMPID,
      C_NAME,
      C_DEPT,
      C_GRADE,
      // Bản cũ đặt tiêu đề "Ngày vào làm/Ngày thôi việc" cho W.START_DATE/W.END_DATE -> dùng nhãn đúng nghĩa.
      { key: 'startDate', titleKey: 'hr.viewTranslate.title.PUBLIC_START_DATE', fallback: 'Ngày bắt đầu', width: '110px', type: 'date' },
      { key: 'endDate', titleKey: 'hr.viewTranslate.title.PUBLIC_END_DATE', fallback: 'Ngày kết thúc', width: '110px', type: 'date' },
      { key: 'cpnyName', titleKey: 'hrm.empinfo.COMPANY_NAME', fallback: 'Tên công ty', width: '220px' },
      { key: 'position', titleKey: 'hr.viewPersonalInfo.title.POSITION_NAME', fallback: 'Vị trí công việc', width: '220px' },
      { key: 'payYear', titleKey: 'hr.hrm.empinfo.MONTH_SALARY.Z', fallback: 'Lương tháng', width: '110px' },
    ],
  },
  // educationSearch.jsp - Học vấn
  education: {
    kind: 'education',
    dateStartedLabel: DATE_OF_AGENCY,
    hasMainBusiness: true,
    hasEmpType: true,
    extras: ['period', 'typeCodes', 'finalDegree', 'institutionName', 'subject'],
    period: { key: 'hrm.empinfo.during_school_days', fallback: 'Thời gian', monthPicker: true },
    typeCodes: { key: 'hrm.empinfo.DEGREE_CODE', fallback: 'Trình độ học vấn', parentCode: '13769' },
    importable: true,
    columns: [
      C_EMPID,
      C_NAME,
      { ...C_DEPT, titleKey: 'hr.viewPersonalInfo.title.DEPTNAME' },
      C_GRADE,
      { key: 'degreeName', titleKey: 'hrm.empinfo.DEGREE_CODE', fallback: 'Trình độ học vấn', width: '140px' },
      { key: 'startDate', titleKey: 'hrm.recruitManage.START_DATE', fallback: 'Ngày nhập học', width: '110px', type: 'date' },
      { key: 'endDate', titleKey: 'hrm.recruitManage.END_DATE', fallback: 'Ngày tốt nghiệp', width: '110px', type: 'date' },
      { key: 'institutionName', titleKey: 'hrm.recruitManage.INSTITUTION_SCHOOL', fallback: 'Trường tốt nghiệp', width: '220px' },
      { key: 'institutionNameEn', titleKey: 'hrm.recruitManage.INSTITUTION_SCHOOL', fallback: 'Trường tốt nghiệp', width: '220px', suffix: ' (EN)' },
      { key: 'subject', titleKey: 'hrm.recruitManage.SUBJECT', fallback: 'Chuyên ngành', width: '180px' },
      { key: 'subjectEn', titleKey: 'hrm.recruitManage.SUBJECT', fallback: 'Chuyên ngành', width: '180px', suffix: ' (EN)' },
    ],
  },
  // bidSearch.jsp - Chứng chỉ
  bid: {
    kind: 'bid',
    dateStartedLabel: DATE_STARTED,
    hasMainBusiness: true,
    hasEmpType: true,
    extras: ['period', 'qualName', 'qualLevel'],
    period: PERIOD,
    importable: false,
    columns: [
      C_EMPID,
      C_NAME,
      C_DEPT,
      C_GRADE,
      { key: 'qualName', titleKey: 'hr.viewCondSql.title.ZIGEZHENGSHU', fallback: 'Chứng chỉ', width: '220px' },
      { key: 'dateObtained', titleKey: 'hrm.empinfo.award_date', fallback: 'Ngày cấp', width: '110px', type: 'date' },
      { key: 'validityDate', titleKey: 'hrm.empinfo.Valid_date', fallback: 'Ngày hết hạn', width: '110px', type: 'date' },
      { key: 'qualLevel', titleKey: 'hrm.empinfo.Qualification_grade', fallback: 'Cấp chứng chỉ', width: '130px' },
      { key: 'qualInstitute', titleKey: 'hrm.empinfo.Issuing_authority', fallback: 'Nơi cấp', width: '200px' },
    ],
  },
  // gradeSearch.jsp - Chức vụ
  grade: {
    kind: 'grade',
    dateStartedLabel: { key: 'hrm.recruitManage.DATE_STARTED', fallback: 'Ngày vào làm' },
    hasMainBusiness: false,
    hasEmpType: false,
    extras: [],
    importable: false,
    columns: [
      C_EMPID,
      C_NAME,
      C_DEPT,
      C_GRADE,
      { key: 'positionNoName', titleKey: 'hrm.contract.POSITION_NO', fallback: 'Chức danh', width: '150px' },
      { key: 'dateStarted', titleKey: 'hrm.empinfo.DATE_STARTED', fallback: 'Ngày vào làm', width: '110px', type: 'date' },
      { key: 'promotionDay', titleKey: 'liang.hr.viewPersonalInfo.title.ADVANCEMENT_DATE', fallback: 'Ngày thăng chức', width: '120px' },
    ],
  },
  // addressSearch.jsp - Địa chỉ
  address: {
    kind: 'address',
    dateStartedLabel: DATE_OF_AGENCY,
    hasMainBusiness: true,
    hasEmpType: true,
    extras: ['addressContent'],
    importable: false,
    columns: [
      C_EMPID,
      C_NAME,
      C_DEPT,
      C_GRADE,
      { key: 'addressTypeName', titleKey: 'hrm.empinfo.FAM_ADDRESS_TYPE', fallback: 'Loại địa chỉ', width: '140px' },
      { key: 'addressContent', titleKey: 'hrm.empinfo.FAM_ADDRESS', fallback: 'Địa chỉ', width: '360px', type: 'wrap' },
      { key: 'effectiveStartDate', titleKey: 'hrm.approve.EFFECTIVE_START_DATE', fallback: 'Ngày hiệu lực', width: '110px', type: 'date' },
    ],
  },
  // recognitionSearch.jsp - Khen thưởng (bản cũ đặt cột Họ tên trước Mã NV)
  recognition: {
    kind: 'recognition',
    dateStartedLabel: { key: 'hrm.empinfo.WORK_DATE_COUNT', fallback: 'Thời gian làm việc' },
    hasMainBusiness: true,
    hasEmpType: true,
    extras: ['period', 'typeCodes'],
    period: PERIOD,
    typeCodes: { key: 'hrm.empinfo.praise_prize', fallback: 'Khen thưởng', parentCode: '14014334' },
    importable: true,
    columns: [
      C_NAME,
      C_EMPID,
      C_DEPT,
      C_EMP_TYPE,
      C_GRADE,
      { key: 'dateStarted', titleKey: 'display.emp.statistics.mes206', fallback: 'Ngày vào làm', width: '110px', type: 'date' },
      { key: 'empOfficeName', titleKey: 'ess.infoApply.renzhizhuangtai', fallback: 'Trạng thái', width: '110px' },
      { key: 'rewardTypeName', titleKey: 'hrm.empinfo.praise_prize', fallback: 'Khen thưởng', width: '160px' },
      { key: 'score', titleKey: 'hr.viewCompetence.title.MARK', fallback: 'Điểm số', width: '80px' },
      { key: 'rewardDate', titleKey: 'hrm.empinfo.praise_prize_date', fallback: 'Ngày khen thưởng', width: '120px', type: 'date' },
      { key: 'rewardCnpy', titleKey: 'hrm.empinfo.Awarding_authority', fallback: 'Đơn vị khen thưởng', width: '170px' },
      { key: 'reward', titleKey: 'hrm.empinfo.BONUS', fallback: 'Tiền thưởng', width: '110px' },
      { key: 'rewardTypeCodeName', titleKey: 'hrm.empinfo.Bonus_payment_code', fallback: 'Mã trả lương', width: '130px' },
      { key: 'remarks', titleKey: 'hrm.empinfo.REMARK', fallback: 'Ghi chú', width: '220px', type: 'wrap' },
      C_CARD,
    ],
  },
  // punishmentSearch.jsp - Kỷ luật
  punishment: {
    kind: 'punishment',
    dateStartedLabel: DATE_STARTED,
    hasMainBusiness: true,
    hasEmpType: true,
    extras: ['period', 'typeCodes'],
    period: PERIOD,
    typeCodes: { key: 'hrm.empinfo.punishment_code', fallback: 'Mã kỷ luật', parentCode: '13997' },
    importable: true,
    columns: [
      C_EMPID,
      C_NAME,
      C_DEPT,
      C_EMP_TYPE,
      C_GRADE,
      { key: 'dateStarted', titleKey: 'hrm.recruitManage.DATE_STARTED', fallback: 'Ngày vào làm', width: '110px', type: 'date' },
      { key: 'punishCodeName', titleKey: 'hrm.empinfo.punishment_code', fallback: 'Mã kỷ luật', width: '150px' },
      { key: 'score', titleKey: 'hr.viewCompetence.title.MARK', fallback: 'Điểm số', width: '80px' },
      { key: 'punishDate', titleKey: 'hrm.empinfo.punishment_day', fallback: 'Ngày kỷ luật', width: '110px', type: 'date' },
      { key: 'punishDepartment', titleKey: 'hrm.empinfo.punishment_organ_name', fallback: 'Đơn vị kỷ luật', width: '170px' },
      { key: 'paycutStartDate', titleKey: 'hrm.empinfo.pay_cut_start_date', fallback: 'Ngày giảm lương', width: '120px', type: 'date' },
      { key: 'paycutEndDate', titleKey: 'hrm.empinfo.pay_cut_end_date', fallback: 'Ngày kết thúc', width: '110px', type: 'date' },
      { key: 'releaseDate', titleKey: 'hrm.empinfo.relieve_day', fallback: 'Ngày xóa bỏ', width: '110px', type: 'date' },
      { key: 'punishReason', titleKey: 'hrm.empinfo.reason', fallback: 'Lý do', width: '220px', type: 'wrap' },
      C_CARD,
    ],
  },
  // retireSearch.jsp - Thôi việc (chỉ NV có EMP_OFFICE = 15120)
  retire: {
    kind: 'retire',
    dateStartedLabel: { key: 'display.emp.statistics.mes206', fallback: 'Ngày vào làm' },
    hasMainBusiness: true,
    hasEmpType: true,
    extras: ['period'],
    period: PERIOD,
    importable: false,
    columns: [
      C_EMPID,
      C_NAME,
      C_DEPT,
      C_GRADE,
      { key: 'dateStarted', titleKey: 'hrm.empinfo.DATE_STARTED', fallback: 'Ngày vào làm', width: '110px', type: 'date' },
      { key: 'dateLeft', titleKey: 'hrm.recruitManage.LEAVE_DATE', fallback: 'Ngày thôi việc', width: '110px', type: 'date' },
      { key: 'cellphone', titleKey: 'hrm.empinfo.FAM_PHONE', fallback: 'Điện thoại', width: '130px' },
      { key: 'mainBusinessName', titleKey: 'hrm.empinfo.MAIN_BUSINESS_NAME', fallback: 'Công việc', width: '150px' },
      { key: 'lizhiReasonName', titleKey: 'hrm.empinfo.REMARK', fallback: 'Ghi chú', width: '220px', type: 'wrap' },
    ],
  },
};
