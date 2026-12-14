package com.ait.ar.attendanceSettings.dto;

import java.util.List;

import javax.validation.constraints.NotBlank;
import javax.validation.constraints.NotEmpty;
import javax.validation.constraints.Pattern;

import lombok.Data;

/** Sửa các ngày được chọn trên Lịch công ty (port updateCompanyCalendarInfo - CompanyCalendarDaoImpl). */
@Data
public class ArCompanyCalendarUpdateRequest {
    /** Danh sách ngày YYYY-MM-DD */
    @NotEmpty(message = "ar.alert.message.viewCompanyCalendar.choosedate")
    private List<@Pattern(regexp = "\\d{4}-\\d{2}-\\d{2}") String> dates;

    /** 1440 ngày thường, 1441 cuối tuần, 1442 ngày lễ */
    @NotBlank
    @Pattern(regexp = "1440|1441|1442")
    private String typeId;

    @NotBlank
    private String shiftNo;
}
