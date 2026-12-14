package com.ait.org.orgManage.dto;

import lombok.Data;

/** 1 dòng quyết định dự kiến (HR_EXPERIENCE_INSIDE) - port từ select "viewOrgPreExperirnceInsideList". */
@Data
public class OrgPreExperienceDto {
    private String seq;
    private String empId;
    private String localName;
    private String postGradeName;
    private String startDate;
    private String transCodeName;
    private String remark;
    private String deptNo;
    private String deptName;
    private String updatedBy;
    private String updatedIp;
    private String updateDate;
}
