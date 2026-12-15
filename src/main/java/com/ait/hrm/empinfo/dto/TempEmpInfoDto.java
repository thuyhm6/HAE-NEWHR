package com.ait.hrm.empinfo.dto;

import lombok.Data;

/**
 * Dòng "Sự việc đặc biệt" (HR_SPECIAL_MATTER) của trang /hrm/empinfo/viewTempEmpInfoList - cột theo
 * select "viewSpecialMatter" (hrm/sqlEmpInfo.xml) dự án cũ. Ngày đã format sẵn trong SQL.
 */
@Data
public class TempEmpInfoDto {
    private String specialNo;
    private String personId;
    private String empId;
    private String localName;
    private String deptName;
    private String postGradeName;
    private String inforDisCode;
    private String inforDisCodeName;
    private String startDate;
    private String endDate;
    private String specialContent;
    private String createdBy;
    private String createDate;
    private String updatedBy;
    private String updateDate;

    // ----- Điều kiện tìm kiếm (chỉ dùng làm tham số mapper) -----
    private String keyword;
    private String deptNo;
    private String searchInforDisCode;
    private String searchStartDate;
    private String searchEndDate;
}
