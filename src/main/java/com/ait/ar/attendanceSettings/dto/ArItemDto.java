package com.ait.ar.attendanceSettings.dto;

import com.ait.sy.sys.dto.SyLanguageNameDto;
import lombok.Data;

import java.util.List;

/** Hạng mục chấm công (AR_ITEM) - màn viewItem. Tên lấy từ SY_GLOBAL_NAME (NO = ITEM_NO). */
@Data
public class ArItemDto {
    private String itemNo;
    private String itemId;
    private String itemName;
    private String shortName;
    private String itemGroupCode;
    private String itemGroup;
    private String hrPolicy;
    private String description;
    private Integer activity;
    /** Tên đa ngôn ngữ (chỉ trả khi xem chi tiết). */
    private List<SyLanguageNameDto> names;
}
