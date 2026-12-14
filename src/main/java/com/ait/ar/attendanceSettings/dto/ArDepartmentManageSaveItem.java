package com.ait.ar.attendanceSettings.dto;

import javax.validation.constraints.NotBlank;

import lombok.Data;

/**
 * Cờ khóa của một dòng AR_DEPARTMENT_MANAGE (addDepartManagerInfo).
 */
@Data
public class ArDepartmentManageSaveItem {
    @NotBlank
    private String manageNo;
    private Integer lockAttenFlag;
    private Integer lockAttenExFlag;
    private Integer lockOtFlag;
}
