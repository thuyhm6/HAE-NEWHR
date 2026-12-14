package com.ait.hrm.recruit.dto;

import lombok.Data;

/**
 * Nhân viên được chọn làm người phỏng vấn (trang interviewSchedule) và
 * dòng chi tiết ý kiến phỏng vấn (viewInterviewAffirmList.jsp bản cũ).
 */
@Data
public class RecInterviewerDto {
    private String personId;
    private String empid;
    private String localName;
    private String deptName;
    private String postGradeName;
    private String officePhone;

    // Chỉ có ở danh sách ý kiến phỏng vấn (REC_AFFIRM)
    private String affirmLevel;
    /** 0 đang duyệt, 1 duyệt, 2 từ chối. */
    private String affirmFlag;
    private String score;
    private String affirmRemark;
}
