package com.ait.org.orgManage.dto;

import lombok.Data;

/** Trạng thái các bước quy trình của 1 phiên bản - port từ select "viewResumeProcess" (sqlOrgManage.xml). */
@Data
public class OrgResumeProcessDto {
    private String no;
    private String copyFlag;
    private String scflFlag;
    private String sczzFlag;
    private String qdzzFlag;
    /** Mã trạng thái (SY_CODE) của phiên bản - '14013947' = đã xác nhận. */
    private String activity;
    private String activityName;
}
