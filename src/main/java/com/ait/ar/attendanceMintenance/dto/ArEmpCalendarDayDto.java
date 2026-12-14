package com.ait.ar.attendanceMintenance.dto;

import lombok.Data;

/**
 * Một ngày trong lịch cá nhân có thể sửa (port select "getEmpCalendarList" - sqlEmpCalendar.xml dự án cũ).
 * Ca / loại ngày mặc định khi hiển thị: có lịch xếp ca riêng (scheduleShiftNo) thì dùng scheduleShiftNo /
 * scheduleTypeid, ngược lại dùng ca / loại ngày của lịch công ty (nhóm ca).
 */
@Data
public class ArEmpCalendarDayDto {
    /** YYYY/MM/DD */
    private String ddateStr;
    private Integer iyear;
    private Integer imonth;
    private Integer iday;
    /** 0 = Chủ nhật */
    private Integer iweek;
    private String typeid;
    private String shiftNo;
    private Integer workdayflag;
    private String scheduleShiftNo;
    private String scheduleTypeid;
    /** Y = ngày nghỉ theo ca (ca 14015838 / 217887) - số ngày tô màu. */
    private String isxiuxi;
}
