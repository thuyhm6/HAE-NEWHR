package com.ait.hrm.empinfo.dto;

import lombok.Data;

/**
 * Một dòng kết quả cho nhóm trang tra cứu /hrm/empinfo/*Search (gộp cột của 10 select cũ trong sqlEmpInfo.xml;
 * mỗi trang chỉ dùng các cột của mình, cột khác để null). Ngày đã format DD/MM/YYYY trong SQL.
 */
@Data
public class EmpInfoSearchRowDto {

    /** Khóa bản ghi để Sửa/Xóa (EMERGENCY_NO, FAMILY_NO, ... ; grade/retire = PERSON_ID; compliance = NO). */
    private String recordNo;

    // ----- Thông tin nhân viên -----
    private String personId;
    private String empId;
    private String localName;
    private String deptName;
    private String postGradeName;
    private String empTypeName;
    private String empOfficeName;
    private String sexName;
    private String dateStarted;
    private String positionNoName;
    private String mainBusinessName;

    // ----- Khẩn cấp (HR_EMERGENCY_ADDRESS) -----
    private String emerTypeName;
    private String emerName;
    private String mainLiaisonOffice;
    private String emerPhone;
    private String emerCellphone;
    private String emerEmail;
    private String emerAddress;

    // ----- Gia đình (HR_FAMILY) -----
    private String famTypeName;
    private String famName;
    private String age;
    private String famBorndate;
    private String famFamilyPhone;
    private String famPhone;
    private String famEducationName;
    private String famCompanyName;
    private String nationalityName;
    private String ocupation;

    // ----- Kinh nghiệm (HR_WORK_EXPERIENCE) / Học vấn (HR_EDUCATION): từ ngày ~ đến ngày -----
    private String startDate;
    private String endDate;
    private String cpnyName;
    private String workAddress;
    private String position;
    private String payYear;
    private String remark;

    // ----- Học vấn (HR_EDUCATION) -----
    private String degreeName;
    private String institutionName;
    private String institutionNameEn;
    private String finalDegree;
    private String subject;
    private String subjectEn;

    // ----- Chứng chỉ (HR_QUALIFICATION) -----
    private String qualName;
    private String dateObtained;
    private String validityDate;
    private String qualLevel;
    private String qualRemark;
    private String qualInstitute;

    // ----- Chức vụ -----
    private String promotionDay;

    // ----- Địa chỉ (HR_ADDRESS_MATTERS) -----
    private String addressTypeName;
    private String effectiveStartDate;
    private String addressContent;

    // ----- Khen thưởng (HR_REWARD) / Kỷ luật (HR_PUNISHMENT) -----
    private String rewardTypeName;
    private String rewardDate;
    private String rewardCnpy;
    private String reward;
    private String rewardTypeCodeName;
    private String punishCodeName;
    private String faultTypeName;
    private String punishDate;
    private String punishDepartment;
    private String punishReason;
    private String paycutStartDate;
    private String paycutEndDate;
    private String releaseDate;
    private String score;
    private String remarks;
    private String personnelCardInquiry;

    // ----- Thôi việc -----
    private String dateLeft;
    private String cellphone;
    private String lizhiReasonName;

    // ----- Ngoại ngữ (ForeignLanguageSearch) -----
    private String languageTypeName;
    private String combinedName;
    private String issuedDate;
    private String expiryDate;
    private String say;
    private String fileNo;
    private String fileName;
    private String createDate;

    // ----- Cam kết tuân thủ (ComplianceSearch) -----
    private String team;
    private String part;
    private String cell;
    private String positionName;
    private String year;
    private String activityName;
    private String signedTime;
    private String ip;
    private String commitNo;
}
