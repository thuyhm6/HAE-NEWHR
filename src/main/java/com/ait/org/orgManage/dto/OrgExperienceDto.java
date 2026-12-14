package com.ait.org.orgManage.dto;

import lombok.Data;

/** 1 dòng quyết định nội bộ (ORG_EXPERIRNCE_INSIDE) - dùng cho Kiểm tra quyết định và Lịch sử thay đổi-cá nhân. */
@Data
public class OrgExperienceDto {
    private String seq;
    private String resumeNo;
    private String personId;
    private String empId;
    private String localName;
    private String deptNo;
    private String deptName;
    private String oldDeptNo;
    private String oldDeptName;
    private String costCenter;
    private String costCenterName;
    private String oldCostCenter;
    private String oldCostCenterName;
    private String experienceType;
    private String experienceTypeName;
    private String postGradeName;
    private String empOfficeName;
    private String startDate;
    private String remark;
    private String isConfirm;
    private String dateStarted;
    private String dutyName;
    private String updateDate;
    private String updatedBy;
}
