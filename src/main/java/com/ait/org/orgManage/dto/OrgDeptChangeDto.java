package com.ait.org.orgManage.dto;

import lombok.Data;

/** 1 dòng lịch sử thay đổi phòng ban (ORG_EXPERIRNCE_INSIDE_DEPT) - port từ select "viewOrgChangeInfoList". */
@Data
public class OrgDeptChangeDto {
    private String seq;
    private String resumeNo;
    private String deptNo;
    private String deptName;
    private String currentDeptNo;
    private String currentDeptName;
    private String experienceType;
    private String experienceName;
    private String remark;
    private String updateDate;
}
