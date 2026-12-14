package com.ait.ar.attendanceSettings.dto;

import java.util.List;

import com.ait.sy.sys.dto.SyLanguageNameDto;

import lombok.Data;

/** Hạng mục tổng hợp (AR_STA_ITEM) - port select "getSummaryItemList" (sqlSummaryItem.xml). */
@Data
public class ArStaItemDto {
    private String itemNo;
    private String staItemId;
    private String itemName;
    private String datatypeName;
    private Integer activity;
    private List<SyLanguageNameDto> names;
}
