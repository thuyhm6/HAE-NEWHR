package com.ait.hrm.recruit.dto;

import lombok.Data;

/**
 * Hồ sơ ứng viên (bảng REC_EMPLOYEE) kèm thông tin phỏng vấn (REC_INTERVIEW / REC_AFFIRM) -
 * dùng chung cho các trang /hrm/recruit/* (danh sách + chi tiết).
 * Ngày đã được format sẵn trong SQL (DD/MM/YYYY).
 */
@Data
public class RecEmployeeDto {
    private String recEmployeeNo;
    private String recInterviewNo;
    private String recAffirmNo;

    private String empName;
    private String certTypeCode;
    private String certTypeName;
    private String certNumber;
    private String empTelphone;
    /** Nơi sinh (HAE) / địa chỉ. */
    private String empAddress;
    private String idcardStartDate;
    private String idcardAddress;
    private String sexCode;
    private String sexName;
    private String nationalityCode;
    private String nationalityName;
    private String maritalStatusCode;
    private String maritalStatusName;
    private String empBirthday;
    private String age;
    private String finalSchool;
    private String finalEduCode;
    private String finalEduName;
    private String subject;
    /** Ngày tốt nghiệp dạng MM/yyyy (lưu nguyên chuỗi như bản cũ). */
    private String finalGradDate;
    private String graduationAchievement;
    private String graduationAchievementName;
    private String averageScore;
    private String languageAbility;
    private String languageAbilityName;
    private String empEmail;
    private String postTypeCode;
    private String postTypeName;
    private String workExperience;
    private String oldCompany;
    private String workDuty;
    private String interviewPeriod;
    private String interviewTime;
    private String interviewAddress;
    private String filePath;
    private String fileName;
    /** 0 = hồ sơ mới, 1 = sắp xếp phỏng vấn, 2 = lưu trữ, 3 = đã lên lịch phỏng vấn. */
    private String recType;

    /** REC_INTERVIEW.INTERVIEW_STATUS: 0 đang tiến hành, 1 duyệt, 2 từ chối. */
    private String interviewStatus;
    /** REC_INTERVIEW.FINAL_CONFIRM: 0 đang tiến hành, 1 duyệt, 2 từ chối. */
    private String finalConfirm;
    private String finalRemark;
    /** REC_AFFIRM.AFFIRM_FLAG của người phỏng vấn đang đăng nhập. */
    private String affirmFlag;
    private String affirmRemark;
    private String score;

    private String createDate;
    private String createdBy;
    private String createdName;
    private String updateDate;
    private String updatedBy;
    private String updatedName;
}
