package com.ait.ess.viewDept.dto;

import lombok.Data;

/** Popup thông tin nhân sự theo EMPID (port viewDeptPersonalInfo.jsp / select "getPersonInfoByid" dự án cũ). */
@Data
public class DeptPersonInfoDto {
    private String empId;
    private String localName;
    private String deptName;
    private String deptNo;
    private String postGradeNo;
    private String mainBusiness;
    private String positionName;
    private String costCenterName;
    private String shiftNoName;
    private String empTypeName;
    private String managerName;
    private String dateStarted;
    private String empOfficeName;
}
