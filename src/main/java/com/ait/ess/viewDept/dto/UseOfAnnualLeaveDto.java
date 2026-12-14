package com.ait.ess.viewDept.dto;

import lombok.Data;

import java.math.BigDecimal;

/**
 * Một dòng tình hình sử dụng phép năm (trang /ess/viewDept/viewUseOfAnnualLeaveList).
 * Port từ select "viewUseOfAnnualLeaveList" (sqlDeptPer.xml) dự án cũ.
 */
@Data
public class UseOfAnnualLeaveDto {

    private String personId;
    private String empId;
    private String localName;
    private String deptNo;
    private String deptName;
    /** DD/MM/YYYY */
    private String dateStarted;
    /** Phép năm được tạo (AR_VAC_EMP.TOT_VAC_CNT). */
    private BigDecimal totVacCnt;
    /** Phép năm đặc biệt (ADD_VAC). */
    private BigDecimal addVac;
    /** Phép còn lại năm ngoái chuyển sang (LAST_YEAR_VAC). */
    private BigDecimal lastYearVac;
    /** Số ngày đã nghỉ nhập tay (USE_VAC_CNT). */
    private BigDecimal useVacCnt;
    /** Số ngày đã nghỉ theo đơn đã xác nhận (AR_USE_VACATION ... 'CONFIRM'). */
    private BigDecimal useVac;
    /** Số ngày đã nghỉ theo đơn đã duyệt (AR_USE_VACATION ... 'AFFIRM'). */
    private BigDecimal affirmUseVac;
    private String remark;
}
