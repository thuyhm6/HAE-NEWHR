package com.ait.ar.attendanceSettings.dto;

import lombok.Data;

/**
 * Một dòng quản lý khóa chấm công theo phòng ban/ngày (AR_DEPARTMENT_MANAGE) - màn hình viewDepartManagerList.
 */
@Data
public class ArDepartmentManageDto {
    private String manageNo;
    private String deptNo;
    private String deptName;
    private String parentDeptNo;
    /** dd/MM/yyyy */
    private String lockDate;
    private Integer lockAttenFlag;
    private Integer lockAttenExFlag;
    private Integer lockOtFlag;
    /** "EMPID--NAME IP" (GET_UPDATED_INFO). */
    private String updatedBy;
    /** dd/MM/yyyy HH24:MI:SS */
    private String updateDate;
    /** Cấp trong cây (LEVEL của CONNECT BY) để thụt lề. */
    private Integer treeLevel;
}
