package com.ait.hrm.empinfo.dto;

import lombok.Data;

/**
 * Một dòng Excel import cho các trang tra cứu /hrm/empinfo/*Search:
 * khen thưởng (importRecruitTempReward), kỷ luật (importRecruitTempDiscipline), học vấn (importEducationProcess).
 * Ngày dạng DD/MM/YYYY (học vấn: MM/YYYY như dữ liệu HR_EDUCATION).
 */
@Data
public class EmpInfoImportRow {
    private int rowNo;
    private String personId;
    private String empId;
    private String localName;

    // Khen thưởng (HR_REWARD)
    private String rewardDate;
    private String rewardType;
    private String otherType;
    private String rewardCnpy;
    private String reward;

    // Kỷ luật (HR_PUNISHMENT)
    private String punishDate;
    private String punishCode;
    private String releaseDate;
    private String punishDepartment;
    private String punishReason;
    private String paycutStartDate;
    private String paycutEndDate;

    // Dùng chung khen thưởng / kỷ luật
    private String score;
    private String remarks;
    private String personnelCardInquiry;

    // Học vấn (HR_EMPLOYEE_TEMP -> procedure HR_EMPLOYEE_INFO_IMP 'EDUCATION')
    private String degreeCode;
    private String institutionName;
    private String institutionNameEn;
    private String startDate;
    private String endDate;
    private String subject;
    private String subjectEn;
    private String subjectSecond;
    private String eduDegNum;
}
