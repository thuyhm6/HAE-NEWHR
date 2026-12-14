package com.ait.ar.attendanceSettings.dto;

import javax.validation.constraints.NotBlank;
import javax.validation.constraints.Pattern;

import lombok.Data;

/** Thêm Lịch công ty theo khoảng ngày (gọi AR_ADD_CALENDER_DATE_P). */
@Data
public class ArCompanyCalendarBatchRequest {
    /** DD/MM/YYYY */
    @NotBlank(message = "ar.alert.message.viewCompanyCalendar.datenull")
    @Pattern(regexp = "\\d{2}/\\d{2}/\\d{4}", message = "ar.alert.message.viewCompanyCalendar.datenull")
    private String fromDate;

    /** DD/MM/YYYY */
    @NotBlank(message = "ar.alert.message.viewCompanyCalendar.datenull")
    @Pattern(regexp = "\\d{2}/\\d{2}/\\d{4}", message = "ar.alert.message.viewCompanyCalendar.datenull")
    private String toDate;

    @NotBlank
    private String workShift;

    @NotBlank
    private String restShift;
}
