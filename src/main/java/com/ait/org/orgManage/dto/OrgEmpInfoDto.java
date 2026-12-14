package com.ait.org.orgManage.dto;

import lombok.Data;

/**
 * Nhân viên thuộc phòng ban - port select "viewCurrentOrgDetailEmpInfo" (HR_EMPLOYEE) và
 * "viewHistoryResumeEmpList" (ORG_EMPLOYEE theo phiên bản) trong sqlOrgManage.xml dự án cũ.
 */
@Data
public class OrgEmpInfoDto {
    private String personId;
    private String empId;
    private String localName;
    private String deptNo;
    private String deptName;
    private String postGradeName;
    private String empTypeName;
    private String empOfficeName;
    private String mainBusinessName;
    private String positionNoName;
    private String postFamilyName;
}
