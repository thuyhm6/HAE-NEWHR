package com.ait.org.orgManage.dto;

import lombok.Data;

/** Lý lịch tổ chức của 1 phòng ban - tab Phòng ban ("viewOrgInfoList") và tab Trưởng phòng ("viewOrgManagerList"). */
@Data
public class OrgDeptHistoryDto {
    private String changeDate;
    private String experienceTypeName;
    private String deptNo;
    private String deptName;
    private String localName;
    private String empId;
    private String empOfficeName;
}
