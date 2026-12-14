package com.ait.ar.attendanceSettings.dto;

import com.ait.sy.sys.dto.SyLanguageNameDto;
import lombok.Data;

import javax.validation.constraints.Max;
import javax.validation.constraints.Min;
import javax.validation.constraints.NotNull;
import java.util.List;

/** Thêm/sửa khoảng thời gian (addCycleInfo / updateCycleInfo bản cũ). */
@Data
public class ArStatisticDateSaveRequest {
    /** Rỗng = thêm mới. */
    private String statNo;
    @NotNull
    @Min(1)
    @Max(31)
    private Integer startDay;
    @NotNull
    @Min(1)
    @Max(31)
    private Integer endDay;
    @NotNull
    private Integer activity;
    private List<SyLanguageNameDto> names;
}
