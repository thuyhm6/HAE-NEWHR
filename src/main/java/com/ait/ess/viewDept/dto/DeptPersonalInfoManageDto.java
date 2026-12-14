package com.ait.ess.viewDept.dto;

import lombok.Data;

/**
 * Thẻ nhân viên trang /ess/viewDept/viewDeptPersonalInfoManageList
 * (port từ select "getOtPersonManageList" - sqlDeptPer.xml dự án cũ).
 */
@Data
public class DeptPersonalInfoManageDto {
    private String personId;
    private String empId;
    private String localName;
    private String costCenter;
    private String headDepartment;
    private String mainBusiness;
    private String positionNo;
    private String empTypeName;
    private String dateStarted;
    private String workAge;
    private String workAgeMonth;
    private String degreeName;
    private String photoPath;
}
