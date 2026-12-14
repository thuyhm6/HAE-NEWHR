package com.ait.pa.salaryCanShu.dto;

import lombok.Data;

import java.math.BigDecimal;

/**
 * Bậc lương theo chức vụ (PA_GRADE_HAOFENG) - port từ viewHaoFengSetList.jsp dự án cũ.
 * Tháng bắt đầu/kết thúc lưu dạng MMYYYY như bản cũ.
 */
@Data
public class PaHaoFengDto {
    private Long seq;
    private String cpnyId;
    /** Mã chức vụ (SY_CODE con của 14015815) */
    private String postGradeNo;
    private String postGradeName;
    /** Mã bậc lương */
    private String payStep;
    private String payStepName;
    /** MMYYYY */
    private String startMonth;
    /** MMYYYY - có thể trống */
    private String endMonth;
    private BigDecimal basePay;
    /** 1 = sử dụng, 0 = không sử dụng */
    private String activity;

    // ── Điều kiện tìm kiếm ──
    private String searchPostGradeNo;
    private String searchPayStep;
    /** null/rỗng = tất cả */
    private String searchActivity;
}
