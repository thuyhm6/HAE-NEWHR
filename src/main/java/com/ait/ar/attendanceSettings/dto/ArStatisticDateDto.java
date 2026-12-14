package com.ait.ar.attendanceSettings.dto;

import com.ait.sy.sys.dto.SyLanguageNameDto;
import lombok.Data;

import java.util.List;

/**
 * Khoảng thời gian chấm công (AR_STATISTIC_DATE) - màn viewCycle.
 * Tên hiển thị lấy theo ngôn ngữ hiện tại từ SY_GLOBAL_NAME (NO = STAT_NO).
 */
@Data
public class ArStatisticDateDto {
    private String statNo;
    private String statName;
    private Integer startDay;
    private Integer endDay;
    private Integer orderno;
    private Integer activity;
    /** Tên đa ngôn ngữ (chỉ trả khi xem chi tiết). */
    private List<SyLanguageNameDto> names;
}
