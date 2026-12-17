import { LabelDef } from './info-search.config';
import { InfoRecord } from './info-search.service';

/**
 * Cấu hình form Thêm/Sửa (modal dùng chung app-info-record-modal) cho 9 trang tra cứu /hrm/empinfo/*Search
 * (gradeSearch, retireSearch, ComplianceSearch chỉ tra cứu nên không có ở đây).
 * Chức năng mới - dự án cũ các trang này chỉ tra cứu; cột nhập lấy theo cột hiển thị của trang + cột gốc trong bảng.
 */
export type InfoRecordKind =
  | 'emergencyAddress'
  | 'family'
  | 'experience'
  | 'education'
  | 'bid'
  | 'address'
  | 'recognition'
  | 'punishment'
  | 'language'
  // Chỉ sửa, chỉ HR - trang hồ sơ /hrm/empinfo/viewPersonalInfo.
  | 'basicInfo'
  | 'personalInfo'
  | 'startPoint'
  | 'contract'
  | 'training'
  | 'specialMatter'
  | 'passport';

/** text | textarea | number | date (DD/MM/YYYY) | month (MM/YYYY) | code (SY_CODE) | check (Y/N) | file | dept (cây phòng ban). */
export type RecordFieldType = 'text' | 'textarea' | 'number' | 'date' | 'month' | 'code' | 'check' | 'file' | 'dept';

export interface RecordField {
  key: keyof InfoRecord;
  label: LabelDef;
  type: RecordFieldType;
  required?: boolean;
  /** Hậu tố nhãn (vd. " (EN)"). */
  suffix?: string;
  /** code: SY_CODE cha. */
  parentCode?: string;
  /** code: danh mục lấy theo giá trị field khác (đổi field đó thì xóa giá trị field này). */
  dependsOn?: keyof InfoRecord;
  /** code + dependsOn: giá trị field cha -> SY_CODE cha (mặc định chính là giá trị field cha). */
  parentOf?: (value: string) => string;
  /** code: nguồn danh mục khác SY_CODE - bậc lương theo chức vụ. */
  source?: 'payStep';
  /** code / dept: trường chứa tên của giá trị hiện tại - để vẫn hiện tên khi mã không còn trong danh mục. */
  nameKey?: keyof InfoRecord;
  /** Chỉ hiển thị, không sửa. */
  readonly?: boolean;
  maxLength?: number;
  /** Chiếm trọn dòng (2 cột). */
  full?: boolean;
}

export interface RecordFormConfig {
  /** Tên dữ liệu trên tiêu đề modal. */
  title: LabelDef;
  /** Ẩn Họ tên / Phòng ban chỉ đọc ở đầu form. */
  hideEmpInfo?: boolean;
  fields: RecordField[];
}

const L = (key: string, fallback: string): LabelDef => ({ key, fallback });

const REMARK = L('hrm.empinfo.REMARK', 'Ghi chú');
const SCORE = L('hr.viewCompetence.title.MARK', 'Điểm số');
const CARD = L('hrm.empinfo.Personnel_card_inquiry', 'Hiển thị HR card');

/** Chức vụ theo Nhóm nhân viên - giống codeRelation của viewSingleStartPoint.jsp; chưa chọn nhóm thì lấy danh mục chung. */
const gradeParent = (family: string): string => (family === '14015813' ? '14015814' : family || '400001');

export const INFO_RECORD_FORMS: Record<InfoRecordKind, RecordFormConfig> = {
  emergencyAddress: {
    title: L('eis.title.emergencyAddress', 'Liên hệ khẩn cấp'),
    fields: [
      { key: 'emerTypeCode', label: L('hrm.empinfo.FAM_TYPE_CODE_NAME', 'Quan hệ'), type: 'code', parentCode: '1693' },
      { key: 'emerName', label: L('hrm.empinfo.EMERGENCY_NAME', 'Người liên hệ'), type: 'text', required: true, maxLength: 100 },
      { key: 'emerPhone', label: L('hrm.empinfo.FAM_PHONE', 'Điện thoại'), type: 'text', maxLength: 50 },
      { key: 'emerPhoneSecond', label: L('hrm.empinfo.LIANXI_DIANHUA_TWO.Z', 'Điện thoại 2'), type: 'text', maxLength: 50 },
      { key: 'emerCellphone', label: L('hrm.empinfo.emer.emerCellphone', 'Di động'), type: 'text', maxLength: 50 },
      { key: 'emerEmail', label: L('hrm.empinfo.EMAIL', 'Email'), type: 'text', maxLength: 100 },
      { key: 'mainLiaisonOffice', label: L('hrm.empinfo.MAIN_CONTACT_AREA', 'Liên hệ chính'), type: 'check' },
      { key: 'emerAddress', label: L('org.title.ADDRESS', 'Địa chỉ'), type: 'textarea', full: true, maxLength: 500 },
    ],
  },
  family: {
    title: L('eis.title.family', 'Thông tin gia đình'),
    fields: [
      { key: 'famTypeCode', label: L('hr.viewCondSql.title.GUANXI', 'Quan hệ'), type: 'code', parentCode: '950', required: true },
      { key: 'famName', label: L('hrm.empinfo.family_name', 'Tên người thân'), type: 'text', required: true, maxLength: 100 },
      { key: 'famBorndate', label: L('hr.viewPersonalInfo.title.DOB', 'Ngày sinh'), type: 'date' },
      { key: 'gender', label: L('ess.empInfo.sexCode', 'Giới tính'), type: 'code', parentCode: '1324' },
      { key: 'famFamilyPhone', label: L('hrm.empinfo.FAM_FAMILY_PHONE', 'Điện thoại gia đình'), type: 'text', maxLength: 50 },
      { key: 'famPhone', label: L('hrm.empinfo.FAM_PHONE', 'Điện thoại'), type: 'text', maxLength: 50 },
      { key: 'famEducation', label: L('hrm.empinfo.DEGREE_CODE', 'Trình độ học vấn'), type: 'code', parentCode: '13769' },
      { key: 'ocupation', label: L('hrm.empinfo.WORK_DUTY.Z', 'Vị trí công việc'), type: 'text', maxLength: 100 },
      { key: 'famCompanyName', label: L('hrm.empinfo.FAM_COMPANY_NAME', 'Đơn vị làm việc'), type: 'text', full: true, maxLength: 200 },
      { key: 'famEmail', label: L('liang.hr.viewPersonalInfo.title.EMAIL', 'Email'), type: 'text', full: true, maxLength: 100 },
      { key: 'famAddress', label: L('hrm.empinfo.FAM_ADDRESS', 'Địa chỉ'), type: 'text', full: true, maxLength: 300 },
      { key: 'remarks', label: REMARK, type: 'textarea', full: true, maxLength: 500 },
    ],
  },
  experience: {
    title: L('eis.title.experience', 'Kinh nghiệm làm việc'),
    fields: [
      { key: 'cpnyName', label: L('hrm.empinfo.COMPANY_NAME', 'Tên công ty'), type: 'text', required: true, full: true, maxLength: 200 },
      { key: 'startDate', label: L('hr.viewTranslate.title.PUBLIC_START_DATE', 'Ngày bắt đầu'), type: 'date' },
      { key: 'endDate', label: L('hr.viewTranslate.title.PUBLIC_END_DATE', 'Ngày kết thúc'), type: 'date' },
      { key: 'position', label: L('hr.viewPersonalInfo.title.POSITION_NAME', 'Vị trí công việc'), type: 'text', maxLength: 200 },
      { key: 'payYear', label: L('hr.hrm.empinfo.MONTH_SALARY.Z', 'Lương tháng'), type: 'number' },
      { key: 'workDeptName', label: L('ess.infoApply.DEPT', 'Bộ phận'), type: 'text', full: true, maxLength: 100 },
      { key: 'workAddress', label: L('eis.field.workAddress', 'Địa chỉ làm việc'), type: 'text', full: true, maxLength: 300 },
      { key: 'remark', label: REMARK, type: 'textarea', full: true, maxLength: 500 },
    ],
  },
  education: {
    title: L('eis.title.education', 'Học vấn'),
    fields: [
      { key: 'degreeCode', label: L('hrm.empinfo.DEGREE_CODE', 'Trình độ học vấn'), type: 'code', parentCode: '13769', required: true },
      { key: 'finalDegree', label: L('hrm.recruitManage.FINAL_DEGREE_WHETHER', 'Công nhận'), type: 'check' },
      { key: 'startDate', label: L('hrm.recruitManage.START_DATE', 'Ngày nhập học'), type: 'month' },
      { key: 'endDate', label: L('hrm.recruitManage.END_DATE', 'Ngày tốt nghiệp'), type: 'month' },
      { key: 'institutionName', label: L('hrm.recruitManage.INSTITUTION_SCHOOL', 'Trường tốt nghiệp'), type: 'text', required: true, maxLength: 200 },
      { key: 'institutionNameEn', label: L('hrm.recruitManage.INSTITUTION_SCHOOL', 'Trường tốt nghiệp'), suffix: ' (EN)', type: 'text', maxLength: 200 },
      { key: 'subject', label: L('hrm.recruitManage.SUBJECT', 'Chuyên ngành'), type: 'text', maxLength: 200 },
      { key: 'subjectEn', label: L('hrm.recruitManage.SUBJECT', 'Chuyên ngành'), suffix: ' (EN)', type: 'text', maxLength: 200 },
    ],
  },
  bid: {
    title: L('eis.title.bid', 'Chứng chỉ'),
    fields: [
      { key: 'qualName', label: L('hr.viewCondSql.title.ZIGEZHENGSHU', 'Chứng chỉ'), type: 'text', required: true, full: true, maxLength: 200 },
      { key: 'dateObtained', label: L('hrm.empinfo.award_date', 'Ngày cấp'), type: 'date' },
      { key: 'validityDate', label: L('hrm.empinfo.Valid_date', 'Ngày hết hạn'), type: 'date' },
      { key: 'qualLevel', label: L('hrm.empinfo.Qualification_grade', 'Cấp chứng chỉ'), type: 'text', maxLength: 100 },
      { key: 'qualInstitute', label: L('hrm.empinfo.Issuing_authority', 'Nơi cấp'), type: 'text', maxLength: 200 },
      { key: 'qualCardNo', label: L('hrm.empinfo.Certificate_number', 'Số chứng chỉ'), type: 'text', full: true, maxLength: 100 },
      { key: 'qualRemark', label: REMARK, type: 'textarea', full: true, maxLength: 500 },
    ],
  },
  address: {
    title: L('eis.title.address', 'Địa chỉ'),
    fields: [
      { key: 'addressType', label: L('hrm.empinfo.FAM_ADDRESS_TYPE', 'Loại địa chỉ'), type: 'code', parentCode: '14013840', required: true },
      { key: 'effectiveStartDate', label: L('hrm.approve.EFFECTIVE_START_DATE', 'Ngày hiệu lực'), type: 'date' },
      { key: 'addressContent', label: L('hrm.empinfo.FAM_ADDRESS', 'Địa chỉ'), type: 'textarea', required: true, full: true, maxLength: 500 },
    ],
  },
  recognition: {
    title: L('eis.title.recognition', 'Khen thưởng'),
    fields: [
      { key: 'rewardType', label: L('hrm.empinfo.praise_prize', 'Khen thưởng'), type: 'code', parentCode: '14014334', required: true },
      { key: 'rewardDate', label: L('hrm.empinfo.praise_prize_date', 'Ngày khen thưởng'), type: 'date', required: true },
      { key: 'rewardCnpy', label: L('hrm.empinfo.Awarding_authority', 'Đơn vị khen thưởng'), type: 'text', maxLength: 200 },
      { key: 'reward', label: L('hrm.empinfo.BONUS', 'Tiền thưởng'), type: 'text', maxLength: 50 },
      { key: 'score', label: SCORE, type: 'number' },
      { key: 'rewardTypeCode', label: L('hrm.empinfo.Bonus_payment_code', 'Mã trả lương'), type: 'code', parentCode: '14014347' },
      { key: 'personnelCardInquiry', label: CARD, type: 'check' },
      { key: 'remarks', label: REMARK, type: 'textarea', full: true, maxLength: 500 },
    ],
  },
  punishment: {
    title: L('eis.title.punishment', 'Kỷ luật'),
    fields: [
      { key: 'punishCode', label: L('hrm.empinfo.punishment_code', 'Mã kỷ luật'), type: 'code', parentCode: '13997', required: true },
      { key: 'punishDate', label: L('hrm.empinfo.punishment_day', 'Ngày kỷ luật'), type: 'date', required: true },
      { key: 'punishDepartment', label: L('hrm.empinfo.punishment_organ_name', 'Đơn vị kỷ luật'), type: 'text', maxLength: 200 },
      { key: 'score', label: SCORE, type: 'number' },
      { key: 'paycutStartDate', label: L('hrm.empinfo.pay_cut_start_date', 'Ngày giảm lương'), type: 'date' },
      { key: 'paycutEndDate', label: L('hrm.empinfo.pay_cut_end_date', 'Ngày kết thúc'), type: 'date' },
      { key: 'releaseDate', label: L('hrm.empinfo.relieve_day', 'Ngày xóa bỏ'), type: 'date' },
      { key: 'personnelCardInquiry', label: CARD, type: 'check' },
      { key: 'punishReason', label: L('hrm.empinfo.reason', 'Lý do'), type: 'textarea', full: true, maxLength: 500 },
      { key: 'remarks', label: REMARK, type: 'textarea', full: true, maxLength: 500 },
    ],
  },
  language: {
    title: L('eis.title.language', 'Chứng chỉ ngoại ngữ'),
    fields: [
      { key: 'languageType', label: L('hrm.empinfo.LANGUAGE', 'Ngôn ngữ'), type: 'code', parentCode: '1703', required: true },
      { key: 'combined', label: L('hr.viewCompetence.title.CREDENTIALS', 'Chứng chỉ'), type: 'code', parentCode: '14014324' },
      { key: 'issuedDate', label: L('ar.viewcycle.title.kaishiri', 'Ngày bắt đầu'), type: 'date' },
      { key: 'expiryDate', label: L('hr.viewCompetence.title.VALIDITY_DATE', 'Ngày hết hạn'), type: 'date' },
      { key: 'say', label: L('hr.viewEvaluate.title.EV_MARK', 'Điểm số'), type: 'text', maxLength: 50 },
      { key: 'listen', label: L('hrm.empinfo.LISTEN.Z', 'Nghe'), type: 'code', parentCode: '14014324' },
      { key: 'read', label: L('hrm.empinfo.READ', 'Đọc'), type: 'code', parentCode: '14014324' },
      { key: 'write', label: L('hrm.empinfo.WRITE', 'Viết'), type: 'code', parentCode: '14014324' },
      { key: 'fileName', label: L('hr.viewBadArchives.title.FILE', 'File'), type: 'file' },
      { key: 'remark', label: REMARK, type: 'textarea', full: true, maxLength: 500 },
    ],
  },
  // ===== Chỉ sửa - trang hồ sơ /hrm/empinfo/viewPersonalInfo =====
  basicInfo: {
    title: L('hrm.empinfo.COMPANYINFORMATIONIN', 'Thông tin cơ bản'),
    // Họ tên / Phòng ban là ô nhập bên dưới nên không hiện lại dạng chỉ đọc.
    hideEmpInfo: true,
    fields: [
      { key: 'localName', label: L('hrm.empinfo.name', 'Họ tên'), type: 'text', required: true, maxLength: 100 },
      { key: 'englishName', label: L('hrm.empinfo.ENGLISH_NAME', 'Tên tiếng Anh'), type: 'text', maxLength: 100 },
      { key: 'deptNo', label: L('hr.viewPersonalInfo.title.DEPTNAME', 'Phòng ban'), type: 'dept', nameKey: 'deptNoName', required: true },
      { key: 'postFamily', label: L('hrm.empinfo.POST_FAMILY', 'Nhóm nhân viên'), type: 'code', parentCode: '14015812', nameKey: 'postFamilyName' },
      { key: 'postGradeNo', label: L('hrm.contract.Rank', 'Chức vụ'), type: 'code', dependsOn: 'postFamily', parentOf: gradeParent, nameKey: 'postGradeName' },
      { key: 'mainBusiness', label: L('org.title.MAIN_BUSINESS', 'Công việc'), type: 'code', parentCode: '400098', nameKey: 'mainBusinessName' },
      { key: 'positionNo', label: L('ess.infoApply.title.dutyName', 'Chức danh'), type: 'code', parentCode: '14014036', nameKey: 'positionName' },
      { key: 'costCenter', label: L('hrm.empinfo.COST_CENTER_NAME_LOCAL', 'Mã chi phí'), type: 'dept', nameKey: 'costCenterName' },
      { key: 'payStepNo', label: L('hrm.recruitManage.NIANZI_DENGJI.Z', 'Bậc lương'), type: 'code', source: 'payStep', dependsOn: 'postGradeNo', nameKey: 'payStepName' },
      { key: 'empTypeCode', label: L('hr.viewPersonalInfo.title.EMP_TYPE_NAME', 'Loại nhân viên'), type: 'code', parentCode: '13864', nameKey: 'empTypeName' },
      { key: 'workShift', label: L('pie.workShift', 'Work Shift'), type: 'code', parentCode: '400216', nameKey: 'workShiftName' },
      { key: 'workAs', label: L('pie.workAs', 'Work As'), type: 'code', parentCode: '14015313', nameKey: 'workAsName' },
      { key: 'dateStarted', label: L('hrm.empinfo.DATE_STARTED', 'Ngày vào công ty'), type: 'date', required: true },
      { key: 'promotionDay', label: L('pie.promotionDay', 'Ngày thăng chức tiêu chuẩn'), type: 'date' },
    ],
  },
  personalInfo: {
    title: L('hr.viewPersonalInfo.title.PERSONAL_INFORMATION', 'Thông tin cá nhân'),
    fields: [
      { key: 'idcardNo', label: L('pa.insurance.title.idNumber', 'Số CMND/CCCD'), type: 'text', maxLength: 50 },
      { key: 'idcardStartDate', label: L('hrm.empinfo.award_date', 'Ngày cấp'), type: 'date' },
      { key: 'issuingAuthority', label: L('hr.viewCredential.title.CREDENTIAL_SOURCE', 'Nơi cấp'), type: 'text', full: true, maxLength: 200 },
      { key: 'regPlace', label: L('hrm.empinfo.HUJIDIZHI', 'Hộ khẩu thường trú'), type: 'text', full: true, maxLength: 300 },
      { key: 'origin', label: L('hr.viewCondSql.title.XIANZHUZHIYOUBIAN', 'Địa chỉ tạm trú'), type: 'text', full: true, maxLength: 300 },
      { key: 'dob', label: L('hrm.empinfo.FAM_BORNDATE', 'Ngày sinh'), type: 'date' },
      { key: 'sexCode', label: L('hrm.empinfo.SEXCODE', 'Giới tính'), type: 'code', parentCode: '1324' },
      { key: 'nationalityCode', label: L('hr.viewPersonalInfo.title.NATIONALITY_NAME', 'Quốc tịch'), type: 'code', parentCode: '870' },
      { key: 'nationCode', label: L('hr.viewPersonalInfo.title.NATION_NAME', 'Dân tộc'), type: 'code', parentCode: '210942' },
      { key: 'cellphone', label: L('hrm.empinfo.CELLPHONE', 'Điện thoại di động'), type: 'text', maxLength: 50 },
      { key: 'emailSecond', label: L('hrm.empinfo.GEREN_EMAIL.Z', 'Email cá nhân'), type: 'text', maxLength: 100 },
      { key: 'maritalStatusCode', label: L('hrm.empinfo.MARITAL_STATUS_NAME', 'Tình trạng hôn nhân'), type: 'code', parentCode: '1709' },
      { key: 'weddingDate', label: L('hr.viewCondSql.title.JIEHUNRIQI', 'Ngày kết hôn'), type: 'date' },
      { key: 'homePhone', label: L('hr.viewHire.title.HOME_PHONE', 'Điện thoại nhà'), type: 'text', maxLength: 50 },
      { key: 'officePhone', label: L('sys.basicMaint.title.companyTelPhoneNo', 'Điện thoại công ty'), type: 'text', maxLength: 50 },
      { key: 'email', label: L('hrm.empinfo.GONGSI_EMAIL.Z', 'Email công ty'), type: 'text', maxLength: 100 },
      { key: 'height', label: L('ess.empInfo.height', 'Chiều cao'), type: 'text', maxLength: 20 },
      { key: 'weight', label: L('ess.empInfo.weight', 'Cân nặng'), type: 'text', maxLength: 20 },
      { key: 'residentialDistinction', label: L('hrm.empinfo.ZHUZHAIQUFEN.Z', 'Phân loại nhà ở'), type: 'code', parentCode: '14013865' },
      { key: 'taxCode', label: L('pa.viewPaEmpAccount.SHUIHAO.b', 'Mã số thuế'), type: 'text', maxLength: 50 },
    ],
  },
  startPoint: {
    title: L('hrm.empinfo.The_person', 'Quyết định nhân sự'),
    fields: [
      { key: 'startDate', label: L('hrm.empinfo.starter_START_DATE', 'Ngày quyết định'), type: 'date', required: true },
      { key: 'transCode', label: L('org.title.EXPERIENCE_TYPE_NAME', 'Loại quyết định'), type: 'code', required: true, parentCode: '14013956', nameKey: 'transCodeName' },
      { key: 'transResource', label: L('hrm.empinfo.TRANS_REASON', 'Lý do'), type: 'code', dependsOn: 'transCode', nameKey: 'transResourceName' },
      { key: 'deptNo', label: L('hr.viewPersonalInfo.title.DEPTNAME', 'Phòng ban'), type: 'dept', nameKey: 'deptNoName' },
      { key: 'postFamily', label: L('hrm.empinfo.POST_FAMILY', 'Nhóm nhân viên'), type: 'code', parentCode: '14015812', nameKey: 'postFamilyName' },
      { key: 'postGradeNo', label: L('hrm.contract.Rank', 'Chức vụ'), type: 'code', dependsOn: 'postFamily', parentOf: gradeParent, nameKey: 'postGradeName' },
      { key: 'mainBusiness', label: L('org.title.MAIN_BUSINESS', 'Công việc'), type: 'code', parentCode: '400098', nameKey: 'mainBusinessName' },
      { key: 'positionNo', label: L('ess.infoApply.title.dutyName', 'Chức danh'), type: 'code', parentCode: '14014036', nameKey: 'positionName' },
      { key: 'empTypeCode', label: L('hr.viewPersonalInfo.title.EMP_TYPE_NAME', 'Loại nhân viên'), type: 'code', parentCode: '13864', nameKey: 'empTypeName' },
      { key: 'costCenter', label: L('hrm.empinfo.COST_CENTER_NAME_LOCAL', 'Mã chi phí'), type: 'dept', nameKey: 'costCenterName' },
      { key: 'empOfficeName', label: L('ess.infoApply.renzhizhuangtai', 'Trạng thái làm việc'), type: 'text', readonly: true },
      { key: 'remark', label: REMARK, type: 'textarea', full: true, maxLength: 300 },
    ],
  },
  contract: {
    title: L('hrm.contract.Contract', 'Hợp đồng'),
    fields: [
      { key: 'contractTypeCode', label: L('hrm.contract.CONTRACT_TYPE', 'Loại hợp đồng'), type: 'code', required: true, parentCode: '123199' },
      { key: 'totalPeriod', label: L('hrm.contract.Contract_TOTAL_PERIOD', 'Lần ký'), type: 'number', maxLength: 10 },
      { key: 'startDate', label: L('hrm.contract.START_CONTRACT_DATE', 'Ngày bắt đầu'), type: 'date', required: true },
      { key: 'endDate', label: L('hrm.contract.END_CONTRACT_DATE', 'Ngày kết thúc'), type: 'date' },
    ],
  },
  training: {
    // Khóa học / địa điểm / ngày là dữ liệu chung của lớp học (module đào tạo) -> chỉ sửa kết quả của nhân viên.
    title: L('hrm.empinfo.Training_information', 'Thông tin đào tạo'),
    fields: [
      { key: 'courseName', label: L('hrm.empinfo.TRAIN_curriculum', 'Khóa học'), type: 'text', readonly: true },
      { key: 'trainAddress', label: L('hrm.empinfo.TRAIN_ADDRESS', 'Địa điểm đào tạo'), type: 'text', readonly: true },
      { key: 'startDate', label: L('hrm.empinfo.START_DATE', 'Ngày bắt đầu'), type: 'text', readonly: true },
      { key: 'endDate', label: L('hrm.empinfo.END_DATE', 'Ngày kết thúc'), type: 'text', readonly: true },
      { key: 'evaResult', label: L('hrm.empinfo.TRAINING_RESULT', 'Kết quả'), type: 'text', full: true, maxLength: 100 },
    ],
  },
  specialMatter: {
    title: L('ar.viewEmpInfoListTanchu.TEJISHIXIANG.b', 'Sự việc đặc biệt'),
    fields: [
      { key: 'inforDisCode', label: L('hr.hrm.empinfo.INFOR_DIS_CODE.Z', 'Phân loại'), type: 'code', required: true, parentCode: '14014361' },
      { key: 'registrationDate', label: L('inct.salesman.createTime', 'Ngày đăng ký'), type: 'date' },
      { key: 'startDate', label: L('hrm.empinfo.START_DATE', 'Ngày bắt đầu'), type: 'date' },
      { key: 'endDate', label: L('hrm.empinfo.END_DATE', 'Ngày kết thúc'), type: 'date' },
      { key: 'generationTitle', label: L('hr.hrm.empinfo.GENERATION_TITLE.Z', 'Tiêu đề'), type: 'text', full: true, maxLength: 200 },
      { key: 'specialContent', label: L('mgmt.col.content', 'Nội dung'), type: 'textarea', full: true, maxLength: 1000 },
    ],
  },
  passport: {
    title: L('hrm.recruitManage.DOCUMENT_information', 'Thông tin giấy tờ'),
    fields: [
      { key: 'relationName', label: L('hrm.recruitManage.IDCARD_PNAME', 'Họ tên'), type: 'text', maxLength: 100 },
      { key: 'relation', label: L('hrm.empinfo.FAM_TYPE_CODE_NAME', 'Quan hệ'), type: 'code', parentCode: '950' },
      { key: 'certificateTypeCode', label: L('hrm.recruitManage.IDCARD_NAME', 'Loại giấy tờ'), type: 'code', parentCode: '14015612' },
      { key: 'certificateNum', label: L('hrm.recruitManage.IDCARD_NO', 'Số giấy tờ'), type: 'text', maxLength: 100 },
      { key: 'certificateDate', label: L('hrm.recruitManage.IDCARD_ENDTIME', 'Ngày hết hạn'), type: 'date' },
      { key: 'officeCode', label: L('hrm.recruitManage.OFFICE_CODE', 'Nơi cấp'), type: 'code', parentCode: '14015630' },
      { key: 'remark', label: REMARK, type: 'textarea', full: true, maxLength: 500 },
    ],
  },
};
