package com.ait.sy.dashboard.dto;

import lombok.Data;

/** Nhân viên có sinh nhật trong tháng - port từ select "getBirthdayList" (sqlLogin.xml) dự án cũ. */
@Data
public class DashboardBirthdayDto {
    private String empId;
    private String personId;
    private String localName;
    private String email;
    /** Ngày sinh dạng DD/MM/YYYY. */
    private String birth;
    private String deptName;
    private String postGradeName;
}
