package com.ait.ar.attendanceSettings.dto;

import lombok.Data;

import javax.validation.constraints.NotBlank;
import javax.validation.constraints.Pattern;

/**
 * Payload lưu phép thêm cho nhân viên (thay cho form addAttendanceEmpSpecialView / updateAttendanceEmpSpecialView JSP cũ).
 * id rỗng = thêm mới, có id = cập nhật.
 */
@Data
public class ArAttendanceEmpSpecialSaveRequest {

    private String id;

    @NotBlank
    private String empId;

    /** dd/MM/yyyy */
    @NotBlank
    @Pattern(regexp = "^\\d{2}/\\d{2}/\\d{4}$")
    private String startDate;

    /** dd/MM/yyyy - rỗng = không giới hạn. */
    @Pattern(regexp = "^(\\d{2}/\\d{2}/\\d{4})?$")
    private String endDate;

    @NotBlank
    private String allowDays;
}
