package com.ait.org.orgManage.dto;

import lombok.Data;

/** Dòng danh sách yêu cầu thay đổi tổ chức (viewResumeList) - port từ select "viewResumeList" (sqlOrgManage.xml). */
@Data
public class OrgResumeDetailDto {
    private String seq;
    private String no;
    private String changeDate;
    private String resumeName;
    private String isCurrentOrg;
    private String changeReason;
    private String createDate;
    private String localName;
    private String updateDate;
    private String updatedBy;
    private String activity;
    private String activityName;
    private String updatedIp;
    private String fromNo;
    private String remark;
    private String experienceType;
    private String experienceTypeName;
}
