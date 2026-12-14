package com.ait.hrm.home.dto;

import lombok.Data;

/**
 * Danh sách nhân viên khi bấm vào 1 con số trong bảng thống kê nhân sự trang chủ HRM
 * (port từ select "getPersonInfo" - sqlRolesGroup.xml dự án cũ).
 */
@Data
public class HrmHomePersonDto {
    private String empId;
    private String localName;
    private String deptName;
    private String postGrade;
    private String mainBusiness;
    private String empType;
    private String empOffice;
    private String dateStarted;
    private String dateLeft;
}
