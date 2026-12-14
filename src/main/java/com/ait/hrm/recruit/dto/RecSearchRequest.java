package com.ait.hrm.recruit.dto;

import lombok.Data;

/**
 * Điều kiện tra cứu dùng chung cho các trang /hrm/recruit/* (tương ứng các field "seach_*" của form JSP cũ).
 * Mỗi trang chỉ dùng một phần các field.
 */
@Data
public class RecSearchRequest {
    /** Họ tên ứng viên (seach_KEY / seach_EMP_NAME). */
    private String key;
    private String postTypeCode;
    private String finalEduCode;
    private String languageAbility;
    private String certNumber;
    private String empTelphone;
    private String oldCompany;
    /** Trạng thái hồ sơ REC_TYPE (seach_TYPE). */
    private String type;
    /** Phỏng vấn hay chưa - SY_CODE 14892: 14893 = đã PV, 14894 = chưa PV (seach_MIANYN). */
    private String mianyn;
    /** REC_INTERVIEW.FINAL_CONFIRM (seach_INTERVIEW). */
    private String interview;
    /** Điểm TB từ ~ đến (seach_S_AVERAGE_SCORE / seach_E_AVERAGE_SCORE). */
    private String startAverageScore;
    private String endAverageScore;
    private String graduationAchievement;
    /** Kinh nghiệm (năm) + kiểu so sánh: 0 = bằng, 1 = lớn hơn hoặc bằng. */
    private String concount;
    private String eqOrMore;
    /** Đợt tuyển dụng từ ngày (đã đổi sang yyyy/MM/dd). */
    private String interviewPeriod;
    /** Tình hình phỏng vấn (seach_INTER_STATUS) - trang duyệt phỏng vấn. */
    private String interStatus;
    /** Nhân sự xác nhận (seach_FINAL_CONFIRM). */
    private String finalConfirm;
}
