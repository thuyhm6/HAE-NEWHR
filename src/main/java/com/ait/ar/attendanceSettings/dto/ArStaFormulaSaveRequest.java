package com.ait.ar.attendanceSettings.dto;

import javax.validation.constraints.NotBlank;
import javax.validation.constraints.Size;

import lombok.Data;

/** Thêm/sửa công thức tổng hợp (addFormulaItem/updateFormulaItem bản cũ). */
@Data
public class ArStaFormulaSaveRequest {
    /** null = thêm mới */
    private String formularNo;

    @NotBlank
    private String itemNo;

    @Size(max = 4000)
    private String condition;

    @NotBlank
    @Size(max = 4000)
    private String formular;
}
