package com.ait.ar.attendanceMintenance.dto;

import lombok.Data;

/**
 * Nhân viên trong popup chọn người (port viewShiftEmpList.jsp dự án cũ) - dùng cho màn hình
 * xếp ca (addEmpShiftView) và lịch cá nhân (viewEmpCalendar).
 */
@Data
public class ArShiftEmpDto {
    private String personId;
    private String empId;
    private String localName;
    private String deptName;
    private String positionName;
    private String statusName;
}
