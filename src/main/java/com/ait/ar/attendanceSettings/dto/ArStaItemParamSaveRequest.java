package com.ait.ar.attendanceSettings.dto;

import javax.validation.constraints.Max;
import javax.validation.constraints.Min;
import javax.validation.constraints.NotBlank;
import javax.validation.constraints.NotNull;
import javax.validation.constraints.Pattern;

import lombok.Data;

/** Thêm/sửa Thông số hạng mục tổng hợp (addSummaryParamItemInfo/updateSummaryParamItemInfo bản cũ). */
@Data
public class ArStaItemParamSaveRequest {
    /** null = thêm mới */
    private String paramNo;

    @NotBlank
    private String itemNo;

    @NotBlank
    @Pattern(regexp = "DAY|HOUR|MINUTE|TIME")
    private String unit;

    @NotBlank
    @Pattern(regexp = "0\\.5|1|0\\.25|0\\.05|0\\.01")
    private String minUnit;

    @NotNull
    @Min(0)
    @Max(1)
    private Integer activity;
}
