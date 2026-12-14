package com.ait.ar.attendanceSettings.dto;

import javax.validation.constraints.NotBlank;
import javax.validation.constraints.NotNull;

import lombok.Data;

/**
 * Mở/đóng đồng loạt theo khoảng ngày + phòng ban (addDepartManagerUnifyInfo).
 */
@Data
public class ArDepartmentManageUnifyRequest {
    @NotBlank
    private String deptNo;
    /** dd/MM/yyyy */
    @NotBlank
    private String startDate;
    /** dd/MM/yyyy */
    @NotBlank
    private String endDate;
    /** 0 = mở, 1 = khóa. */
    @NotNull
    private Integer flag;
    /** true = gồm cả phòng ban con. */
    private boolean sonFlag;
}
