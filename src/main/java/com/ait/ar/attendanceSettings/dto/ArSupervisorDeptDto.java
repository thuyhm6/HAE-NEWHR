package com.ait.ar.attendanceSettings.dto;

import lombok.Data;

/**
 * Node cây phòng ban dùng để phân quyền cho người chấm công (port getDeptTree).
 */
@Data
public class ArSupervisorDeptDto {
    private String deptNo;
    private String parentDeptNo;
    private String deptName;
    private Integer deptLevel;
    /** 1 = phòng ban đã được phân quyền cho người chấm công. */
    private Integer checked;
}
