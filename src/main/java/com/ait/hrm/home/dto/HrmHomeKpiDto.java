package com.ait.hrm.home.dto;

import lombok.Data;

/** Các chỉ số KPI đầu trang dashboard HRM (1 dòng, tính trong SQL). */
@Data
public class HrmHomeKpiDto {
    /** Đang làm việc hôm nay. */
    private int headcount;
    /** Đang làm việc tại ngày đầu tháng. */
    private int headcountMonthStart;
    /** Đang làm việc tại ngày 01/01 năm nay. */
    private int headcountYearStart;
    private int newThisMonth;
    private int quitThisMonth;
    /** Nghỉ việc lũy kế từ 01/01 tới hôm nay. */
    private int quitYtd;
    /** Số người có đơn nghỉ phép đã duyệt bao trùm hôm nay. */
    private int onLeaveToday;
    private double otHoursThisMonth;
    private double otHoursLastMonth;
}
