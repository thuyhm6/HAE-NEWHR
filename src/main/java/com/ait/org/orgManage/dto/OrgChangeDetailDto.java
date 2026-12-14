package com.ait.org.orgManage.dto;

import lombok.Data;

/**
 * Chi tiết thay đổi theo phiên bản (Kiểm tra thay đổi) - tab "Thông tin tổ chức" (select
 * "viewChangeDetailOrgInfoList") và tab "Thông tin cá nhân" (select "viewChangeDetailEmpInfoList").
 */
@Data
public class OrgChangeDetailDto {
    private String deptNo;
    private String deptName;
    private String deptType;
    private String costCenter;
    private String costCenterName;
    private String headDepartment;
    private String empId;
    private String localName;
    private String empOfficeName;
    private String postGradeName;
    private String businessName;
}
