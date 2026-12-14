package com.ait.ar.attendanceMintenance.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Dữ liệu quẹt thẻ suất ăn (AR_MAC_RECORDS_MEAL_HAE) - port từ select "getArCardRecordMealList"
 * (sqlArCardRecord.xml) dự án cũ, màn hình viewArCardRecordMeal.
 */
@Data
@NoArgsConstructor
public class ArMacRecordEatDto {

    // ── Cột hiển thị ──
    private String recordNo;
    private String cardNo;
    private String localName;
    private String deptName;
    private String postGradeName;
    /** Day (COMPARE_DATE) - DD/MM/YYYY. */
    private String compareDate;
    /** Ngày công (AR_DATE_STR) - DD/MM/YYYY. */
    private String arDateStr;
    /** Ngày quẹt thẻ - DD/MM/YYYY. */
    @JsonProperty("rDate")
    private String rDate;
    /** Giờ quẹt thẻ - HH24:MI. */
    @JsonProperty("rTime")
    private String rTime;
    /** Gate (REMARK = tên thiết bị đọc thẻ). */
    private String remark;
    /** Loại bữa ăn: Breakfast / Lunch / Dinner / Night_meal / Unknown. */
    private String mealType;
    private String insertBy;

    // ── Bộ lọc ──
    private String keyword;
    private String deptNo;
    /** yyyy-MM-dd */
    private String fromDate;
    /** yyyy-MM-dd */
    private String toDate;

    // ── Phân trang ──
    private int draw;
    private int start;
    private int length;
}
