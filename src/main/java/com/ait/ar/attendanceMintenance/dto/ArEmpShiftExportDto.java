package com.ait.ar.attendanceMintenance.dto;

import lombok.Data;

/** Dòng xuất Excel lịch xếp ca (port ExcelExportCtroller#exportArShiftExcel dự án cũ). */
@Data
public class ArEmpShiftExportDto {
    private String empId;
    private String localName;
    private String deptName;
    private String shiftName;
    /** DD/MM/YYYY */
    private String arDateStr;
    private String createEmpId;
    private String createName;
    /** DD/MM/YYYY */
    private String createDate;
}
