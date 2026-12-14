package com.ait.org.orgManage.dto;

import lombok.Data;

/** 1 dòng Kiểm tra trưởng bộ phận - port từ select "viewDeptManagerCheck" (sqlOrgManage.xml). */
@Data
public class OrgDeptManagerCheckDto {
    private String deptNo;
    private String parentDeptNo;
    private String deptName;
    /** PERSON_ID trưởng bộ phận (ORG_INFO.MANAGER_EMP_ID). */
    private String managerEmpId;
    private String localName;
    private String empId;
    private String postGradeName;
    private String positionNoName;
    private String statusCodeName;
    private String isPartTime;
    private String updatedBy;
    private String updateDate;
    /** Cấp trong cây (LEVEL của CONNECT BY) - dùng thụt lề / thu gọn như treeTable bản cũ. */
    private Integer treeLevel;
}
