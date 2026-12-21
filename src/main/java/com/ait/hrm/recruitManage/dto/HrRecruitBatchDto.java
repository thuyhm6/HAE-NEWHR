package com.ait.hrm.recruitManage.dto;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class HrRecruitBatchDto {

    // Pagination
    private int draw;
    private int start;
    private int length;

    // HR_RECRUIT_REGISTER_INFO fields
    private String registerSeq;
    private String registerDate;
    private String registerRemark;
    private String registerActivity;

    // HR_EMPLOYEE_RECRUIT_BATCH fields
    private String seq;
    private String empId;
    private String vietnamName;
    private String englishName;
    private String dob;
    private String dateStarted;
    private String endProbationDate;
    private String joinType;
    private String joinDetailType;
    private String deptno;
    private String postGradeNo;
    private String mainBusiness;
    private String postFamily;
    private String empTypeCode;
    private String positionNo;
    private String costCenter;
    private String finalDegreeCode;
    private String endDate;
    private String institutionName;
    private String subjectName;
    private String idcardNo;
    private String idcardSDate;
    private String issuingAuthority;
    private String sexcode;
    private String nationalityCode;
    private String nationCode;
    private String maritalStatusCode;
    private String emailSecond;
    private String homePhone;
    private String telephone;
    private String addressContent;
    private String regPlace;
    // Port importRecruitTempHAE / addRecruitBatchInfo (dự án cũ): các trường HAE bổ sung
    private String promotionDate;          // PROMOTION_DATE (yyyy/MM/dd)
    private String testNot;                // TEST_NOT – hưởng full lương (Y/N)
    private String payStepNo;              // PAY_STEP_NO – bậc lương (SY_CODE 14016325)
    private String startDate;              // START_DATE – tháng nhập học (MM/yyyy)
    private String institutionNameEng;     // INSTITUTION_NAME_ENG
    private String subjectNameEng;         // SUBJECT_NAME_ENG
    private String graduationAchievement;  // GRADUATION_ACHIEVEMENT – xếp loại TN (14014324)
    private String averageScore;           // AVERAGE_SCORE
    private String languageAbility;        // LANGUAGE_ABILITY – ngoại ngữ (14015514)
    private String email;                  // EMAIL – email công ty
    private String singId;                 // SING_ID – EagleM ID
    private String workShift;              // WORK_SHIFT – ca làm việc (400216)
    private String workAs;                 // WORK_AS – vị trí làm việc (14015313)
    private String profileNumber;          // PROFILE_NUMBER – số hồ sơ
    private String payStepName;
    private String graduationAchievementName;
    private String languageAbilityName;
    private String workShiftName;
    private String workAsName;
    private String activity;
    private String lineId;
    private String personId;

    // Display fields (joined from code tables)
    private String joinTypeName;
    private String joinDetailTypeName;
    private String deptName;
    private String postGradeName;
    private String mainBusinessName;
    private String postFamilyName;
    private String empTypeName;
    private String positionNoName;
    private String finalDegreeName;
    private String sexName;
    private String nationalityName;
    private String nationName;
    private String maritalStatusName;
}
