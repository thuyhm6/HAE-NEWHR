package com.ait.org.orgManage.dto;

import lombok.Data;

/** Phiên bản thay đổi tổ chức (ORG_RESUME_INFO) - port từ select "viewResumeList" (sqlOrgManage.xml). */
@Data
public class OrgResumeOptionDto {
    private String no;
    private String resumeName;
    private String changeDate;
    private String activity;
    private String activityName;
}
