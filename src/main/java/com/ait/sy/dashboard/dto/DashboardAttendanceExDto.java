package com.ait.sy.dashboard.dto;

import lombok.Data;

/**
 * Dòng "Tình hình chấm công" trên trang chủ - dùng chung cho các select "viewAttendanceEx"
 * (MyHome: từng ngày bất thường của bản thân), "viewAttendanceExCoor" (Coordinator/Management:
 * số người theo loại + ngày), "viewAttendanceManagement" / "viewOTManagement" (Management:
 * tổng nghỉ phép / tăng ca hôm qua) - sqlLogin.xml dự án cũ.
 */
@Data
public class DashboardAttendanceExDto {
    private String pkNo;
    private String itemNo;
    private String itemName;
    /** Số nhân viên (các select dạng thống kê). */
    private String empNum;
    /** Ngày dạng DD/MM/YYYY (riêng viewAttendanceEx là DD-MM-YYYY như bản cũ). */
    private String arDateStr;
}
