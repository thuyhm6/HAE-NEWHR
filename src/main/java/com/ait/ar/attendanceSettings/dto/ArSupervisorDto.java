package com.ait.ar.attendanceSettings.dto;

import lombok.Data;

/**
 * Một dòng danh sách "Người chấm công" (AR_SUPERVISOR) - màn hình viewAttendanceKeeper.
 */
@Data
public class ArSupervisorDto {
    private String personId;
    private String empId;
    private String localName;
    private String deptName;
    /** dd/MM/yyyy */
    private String createDate;
    private String createdName;
    private String modifyYn;
}
