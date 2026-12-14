package com.ait.ar.attendanceSettings.dto;

import lombok.Data;

/** Tham số khoảng thời gian theo công ty (AR_STATISTIC_DATE_PARAM) - màn viewCycleParameter. */
@Data
public class ArStatisticDateParamDto {
    private String paramNo;
    private String statNo;
    private String statName;
    private String cpnyId;
    private String cpnyName;
    /** DD/MM/YYYY */
    private String startDate;
    /** DD/MM/YYYY */
    private String endDate;
    private Integer activity;
}
