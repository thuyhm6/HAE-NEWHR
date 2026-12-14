package com.ait.ar.attendanceSettings.dto;

import java.util.List;

import javax.validation.constraints.NotBlank;
import javax.validation.constraints.Size;

import com.ait.sy.sys.dto.SyLanguageNameDto;

import lombok.Data;

/** Thêm/sửa Hạng mục tổng hợp (addSummaryItemInfo/updateSummaryItemInfo bản cũ). */
@Data
public class ArStaItemSaveRequest {
    /** null = thêm mới */
    private String itemNo;

    @NotBlank
    @Size(max = 50)
    private String staItemId;

    private List<SyLanguageNameDto> names;
}
