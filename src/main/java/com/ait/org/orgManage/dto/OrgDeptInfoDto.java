package com.ait.org.orgManage.dto;

import lombok.Data;

/**
 * Thông tin phòng ban + trưởng bộ phận - port select "viewCurrentOrgDetailOrgInfo" (tổ chức hiện tại) và
 * "viewResumeDeptList" (tổ chức lịch sử theo phiên bản) trong sqlOrgManage.xml dự án cũ.
 */
@Data
public class OrgDeptInfoDto {
    private String deptNo;
    private String deptName;
    private String parentDeptNo;
    private String deptTypeName;
    private String costCenterName;
    private String workAreaName;
    private String managerEmpId;
    private String localName;
    private String empId;
    private String postGradeName;
    private String empOfficeName;
    private String empCnt;
    private String updatedBy;
    private String updatedIp;
    private String updateDate;
}
