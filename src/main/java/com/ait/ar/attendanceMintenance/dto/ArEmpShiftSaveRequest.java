package com.ait.ar.attendanceMintenance.dto;

import lombok.Data;

import javax.validation.constraints.NotBlank;
import javax.validation.constraints.NotEmpty;
import javax.validation.constraints.Pattern;
import java.util.List;

/**
 * Yêu cầu xếp ca (port addEmpShift / addEmpShiftByDeptId / addEmpShiftBydynamicGroup /
 * addEmpShiftByClassNum dự án cũ). Danh sách ca theo thứ tự luân phiên (shift_s bản cũ).
 */
@Data
public class ArEmpShiftSaveRequest {

    /** EMPLOYEE | DEPARTMENT | GROUP | CLASS - giống radio "group" 1..4 bản cũ. */
    @NotBlank
    @Pattern(regexp = "EMPLOYEE|DEPARTMENT|GROUP|CLASS")
    private String type;

    /** dd/MM/yyyy */
    @NotBlank
    private String fromDate;

    /** dd/MM/yyyy */
    @NotBlank
    private String toDate;

    /** Mã ca theo thứ tự luân phiên. */
    @NotEmpty
    private List<String> shiftNos;

    /** type = EMPLOYEE */
    private List<String> personIds;

    /** type = DEPARTMENT */
    private String deptNo;
    private boolean includeSubDept;

    /** type = GROUP (AR_DYNAMIC_GROUP.GROUP_NO) */
    private String dynamicGroupNo;

    /** type = CLASS (SY_CODE 400223) */
    private String classShiftNo;
}
