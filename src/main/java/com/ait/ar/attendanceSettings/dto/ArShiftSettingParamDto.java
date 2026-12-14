package com.ait.ar.attendanceSettings.dto;

import lombok.Data;

/** Tham số ca (AR_SHIFT020) - port getShiftParameterList (sqlShift.xml). */
@Data
public class ArShiftSettingParamDto {
    private String pkNo;
    private String shiftId;
    private String itemNo;
    private String itemName;
    /** -1 hôm trước, 0 trong ngày, 1 hôm sau. */
    private Integer beginDayOffset;
    /** HH24:MI */
    private String fromTime;
    private Integer endDayOffset;
    /** HH24:MI */
    private String toTime;
    private String otTimeStart;
}
