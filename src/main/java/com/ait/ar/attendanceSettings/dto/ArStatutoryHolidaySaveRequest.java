package com.ait.ar.attendanceSettings.dto;

import javax.validation.constraints.NotBlank;
import javax.validation.constraints.Pattern;
import javax.validation.constraints.Size;

import lombok.Data;

/** Lưu ngày lễ pháp định (thêm/sửa đều UPDATE AR_CALENDER như bản cũ). */
@Data
public class ArStatutoryHolidaySaveRequest {
    /** DD/MM/YYYY */
    @NotBlank(message = "ar.alert.message.viewCompanyCalendar.datenull")
    @Pattern(regexp = "\\d{2}/\\d{2}/\\d{4}", message = "ar.alert.message.viewCompanyCalendar.datenull")
    private String ddate;

    /** 1441 cuối tuần, 1442 ngày lễ */
    @NotBlank
    @Pattern(regexp = "1441|1442")
    private String typeId;

    @NotBlank
    private String shiftNo;

    @Size(max = 500)
    private String remark;

    /** true = sửa (chỉ để chọn thông báo trả về), false = thêm. */
    private boolean edit;
}
