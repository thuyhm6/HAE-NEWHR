package com.ait.ar.attendanceSettings.dto;

import lombok.Data;

/** Thông số hạng mục tổng hợp (AR_STA_ITEM_PARAM) - port select "getSummaryParamItemList" (sqlSummaryItem.xml). */
@Data
public class ArStaItemParamDto {
    private String paramNo;
    private String itemNo;
    private String staItemId;
    private String itemName;
    private String cpnyId;
    private String cpnyName;
    /** DAY / HOUR / MINUTE / TIME */
    private String unit;
    private String minUnit;
    private Integer activity;
    private Integer calOrder;
}
