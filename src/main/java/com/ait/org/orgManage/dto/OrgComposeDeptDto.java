package com.ait.org.orgManage.dto;

import lombok.Data;

/** Form phòng ban của màn Biên soạn tổ chức (viewModifyOrgInfo) - port select "viewResumeDeptList" (SON_FLAG=1). */
@Data
public class OrgComposeDeptDto {
    private String deptNo;
    private String deptName;
    private String parentDeptNo;
    private String parentDeptName;
    private String orgNameEng;
    private String deptType;
    private String orgLevel;
    private String managerEmpId;
    private String localName;
    private String empId;
    private String empTypeName;
    private String empOfficeName;
    private String isPartTime;
    private String dateCreated;
    private String costCenter;
    private String orderNo;
}
