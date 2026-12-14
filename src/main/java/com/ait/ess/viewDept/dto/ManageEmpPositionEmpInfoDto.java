package com.ait.ess.viewDept.dto;

import lombok.Data;

/** Thông tin đầu popup quá trình điều động (port select "getEmpInfoById" - sqlDeptPer.xml dự án cũ). */
@Data
public class ManageEmpPositionEmpInfoDto {
    private String localName;
    private String empId;
    private String deptName;
    private String postGradeNo;
}
