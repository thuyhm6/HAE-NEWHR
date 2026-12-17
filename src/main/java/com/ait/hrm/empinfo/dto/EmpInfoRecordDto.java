package com.ait.hrm.empinfo.dto;

import lombok.Data;

/**
 * Một bản ghi để Thêm / Sửa trên nhóm trang tra cứu /hrm/empinfo/*Search (modal dùng chung, theo {@code kind}).
 * Gộp các cột nhập được của từng bảng; mỗi loại chỉ dùng các trường của mình, trường khác để null.
 *
 * <p>Ngày dạng DD/MM/YYYY (SQL TO_DATE); riêng học vấn startDate/endDate dạng MM/YYYY (HR_EDUCATION lưu chuỗi).
 * Mã danh mục là CODE_NO của SY_CODE.</p>
 */
@Data
public class EmpInfoRecordDto {

    /**
     * emergencyAddress | family | experience | education | bid | address | recognition | punishment | language;
     * chỉ sửa, từ trang hồ sơ viewPersonalInfo: basicInfo | personalInfo (recordNo = PERSON_ID) | startPoint | contract |
     * training | specialMatter | passport.
     */
    private String kind;
    /** Khóa bản ghi (null = thêm mới). */
    private String recordNo;

    // ----- Nhân viên (chỉ đọc trên form) -----
    private String personId;
    private String empId;
    private String localName;
    private String deptName;

    // ----- Liên hệ khẩn cấp (HR_EMERGENCY_ADDRESS) -----
    private String emerTypeCode;
    private String emerName;
    private String mainLiaisonOffice;
    private String emerPhone;
    private String emerPhoneSecond;
    private String emerCellphone;
    private String emerEmail;
    private String emerAddress;

    // ----- Gia đình (HR_FAMILY) -----
    private String famTypeCode;
    private String famName;
    private String famBorndate;
    private String gender;
    private String famPhone;
    private String famFamilyPhone;
    private String famEducation;
    private String ocupation;
    private String famCompanyName;
    private String famEmail;
    private String famAddress;

    // ----- Kinh nghiệm (HR_WORK_EXPERIENCE) / Học vấn (HR_EDUCATION) dùng chung startDate/endDate -----
    private String startDate;
    private String endDate;
    private String cpnyName;
    private String position;
    private String payYear;
    private String workAddress;
    /** Bộ phận ở công ty cũ (HR_WORK_EXPERIENCE.DEPT_NAME) - khác deptName của nhân viên. */
    private String workDeptName;
    private String remark;

    // ----- Học vấn (HR_EDUCATION) -----
    private String degreeCode;
    private String institutionName;
    private String institutionNameEn;
    private String subject;
    private String subjectEn;
    private String finalDegree;

    // ----- Chứng chỉ (HR_QUALIFICATION) -----
    private String qualName;
    private String dateObtained;
    private String validityDate;
    private String qualLevel;
    private String qualInstitute;
    private String qualCardNo;
    private String qualRemark;

    // ----- Địa chỉ (HR_ADDRESS_MATTERS) -----
    private String addressType;
    private String effectiveStartDate;
    private String addressContent;

    // ----- Khen thưởng (HR_REWARD) / Kỷ luật (HR_PUNISHMENT) -----
    private String rewardType;
    private String rewardDate;
    private String rewardCnpy;
    private String reward;
    private String rewardTypeCode;
    private String punishCode;
    private String punishDate;
    private String punishDepartment;
    private String paycutStartDate;
    private String paycutEndDate;
    private String releaseDate;
    private String punishReason;
    private String score;
    private String remarks;
    private String personnelCardInquiry;

    // ----- Ngoại ngữ (HR_LANGUAGE_LEVEL + ESS_FILE) -----
    private String languageType;
    private String combined;
    private String issuedDate;
    private String expiryDate;
    private String say;
    private String listen;
    private String read;
    private String write;
    private String fileNo;
    private String fileName;

    // ----- Thông tin cơ bản (HR_EMPLOYEE) / Quyết định nhân sự (HR_EXPERIENCE_INSIDE); *Name chỉ để hiển thị -----
    private String englishName;
    private String deptNo;
    private String deptNoName;
    private String postFamily;
    private String postFamilyName;
    private String postGradeNo;
    private String postGradeName;
    private String mainBusiness;
    private String mainBusinessName;
    private String positionNo;
    private String positionName;
    private String costCenter;
    private String costCenterName;
    private String payStepNo;
    private String payStepName;
    private String empTypeCode;
    private String empTypeName;
    private String workShift;
    private String workShiftName;
    private String workAs;
    private String workAsName;
    private String dateStarted;
    /** HR_EMPLOYEE.PROMOTION_DAY - VARCHAR2 dạng DD/MM/YYYY. */
    private String promotionDay;
    private String transCode;
    private String transCodeName;
    private String transResource;
    private String transResourceName;
    private String empOfficeName;

    // ----- Thông tin cá nhân (HR_PERSONAL_INFO + HR_EMPLOYEE.TAX_CODE) -----
    private String idcardNo;
    private String idcardStartDate;
    private String issuingAuthority;
    private String regPlace;
    private String dob;
    private String origin;
    private String sexCode;
    private String nationalityCode;
    private String nationCode;
    private String cellphone;
    private String emailSecond;
    private String maritalStatusCode;
    private String weddingDate;
    private String homePhone;
    private String officePhone;
    private String email;
    private String height;
    private String weight;
    private String residentialDistinction;
    private String taxCode;

    // ----- Hợp đồng (HR_CONTRACT) -----
    private String contractTypeCode;
    private String totalPeriod;

    // ----- Đào tạo (EDU_FREE_EMPLOYEE) - chỉ sửa kết quả của nhân viên -----
    private String courseName;
    private String trainAddress;
    private String evaResult;

    // ----- Sự việc đặc biệt (HR_SPECIAL_MATTER) -----
    private String registrationDate;
    private String inforDisCode;
    private String generationTitle;
    private String specialContent;

    // ----- Giấy tờ (HR_PASSPORT_PERSON) -----
    private String relationName;
    private String relation;
    private String certificateTypeCode;
    private String certificateNum;
    private String certificateDate;
    private String officeCode;
}
