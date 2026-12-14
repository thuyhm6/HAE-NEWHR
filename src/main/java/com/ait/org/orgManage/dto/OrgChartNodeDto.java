package com.ait.org.orgManage.dto;

import lombok.Data;

/** 1 phòng ban trên sơ đồ tổ chức (viewOrgInfo) - port select "getDeptInfo" (sqlOrgManage.xml) dự án cũ. */
@Data
public class OrgChartNodeDto {
    private String deptNo;
    private String parentDeptNo;
    /** LEVEL của CONNECT BY (cột D_LEVEL bản cũ). */
    private Integer treeLevel;
    private String pname;
    private String managerEmpId;
    private String localName;
    private String postGradeName;
    private String positionNoName;
    private String photoPath;
    private String empCnt;
}
