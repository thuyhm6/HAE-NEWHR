package com.ait.ar.attendanceSettings.dto;

import lombok.Data;

/** 1 ngày trong Lịch công ty (AR_CALENDER) - port select "getCompanyCalendarList" (sqlCompanyCalendar.xml). */
@Data
public class ArCompanyCalendarDayDto {
    /** YYYY-MM-DD */
    private String dateKey;
    private Integer iyear;
    private Integer imonth;
    private Integer iday;
    /** 0 = Chủ nhật ... 6 = Thứ bảy */
    private Integer iweek;
    private Integer workdayflag;
    private String typeId;
    private String typeName;
    private String shiftNo;
    private String shiftName;
    private Integer statutoryFlag;
    private String remark;
}
