package com.ait.ar.report.dto;

import lombok.Data;

/**
 * 1 dòng ca làm theo ngày của nhân viên (getArDeptShiftList bản gốc) hoặc ca theo lịch công ty
 * (getArCompanyCalendarShiftList - khi đó chỉ có arDateStr + shiftName).
 */
@Data
public class ArDeptShiftRowDto {
    private String empId;
    private String localName;
    private String deptName;
    private String shiftName;
    /** Ngày dạng YYYY-MM-DD */
    private String arDateStr;
}
