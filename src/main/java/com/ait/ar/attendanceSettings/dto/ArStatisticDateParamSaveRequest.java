package com.ait.ar.attendanceSettings.dto;

import lombok.Data;

import javax.validation.constraints.NotBlank;
import javax.validation.constraints.NotNull;
import javax.validation.constraints.Pattern;

/** Thêm/sửa tham số khoảng thời gian (addCycleParamInfo / updateCycleParamInfo bản cũ). */
@Data
public class ArStatisticDateParamSaveRequest {
    /** Rỗng = thêm mới. */
    private String paramNo;
    @NotBlank
    private String statNo;
    /** dd/MM/yyyy */
    @NotBlank
    @Pattern(regexp = "\\d{2}/\\d{2}/\\d{4}")
    private String startDate;
    /** dd/MM/yyyy */
    @NotBlank
    @Pattern(regexp = "\\d{2}/\\d{2}/\\d{4}")
    private String endDate;
    @NotNull
    private Integer activity;
}
