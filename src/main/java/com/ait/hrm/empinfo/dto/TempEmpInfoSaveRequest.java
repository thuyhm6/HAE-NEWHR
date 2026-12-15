package com.ait.hrm.empinfo.dto;

import lombok.Data;

import javax.validation.constraints.NotBlank;
import javax.validation.constraints.Pattern;
import javax.validation.constraints.Size;

/**
 * Thêm/Sửa "Sự việc đặc biệt" - port addTempEmpInfo (insertSpecialMatter) / updateTempEmpInfoSpecial
 * (editSpecialMatter) dự án cũ. specialNo rỗng = thêm mới.
 */
@Data
public class TempEmpInfoSaveRequest {

    private static final String DATE_PATTERN = "^$|^\\d{2}/\\d{2}/\\d{4}$";

    /** Khóa chính; rỗng khi thêm mới (mapper gán từ sequence sau khi insert). */
    private String specialNo;

    @NotBlank(message = "personId is required")
    private String personId;

    @NotBlank(message = "inforDisCode is required")
    private String inforDisCode;

    /** DD/MM/YYYY */
    @Pattern(regexp = DATE_PATTERN, message = "dd/MM/yyyy")
    private String startDate;

    /** DD/MM/YYYY */
    @Pattern(regexp = DATE_PATTERN, message = "dd/MM/yyyy")
    private String endDate;

    @Size(max = 2000)
    private String specialContent;
}
