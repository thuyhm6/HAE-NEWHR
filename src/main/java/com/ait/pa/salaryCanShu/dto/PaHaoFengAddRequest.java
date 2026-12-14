package com.ait.pa.salaryCanShu.dto;

import lombok.Data;

import javax.validation.constraints.NotBlank;
import javax.validation.constraints.Pattern;
import java.math.BigDecimal;

/**
 * Thêm mới bậc lương - thay cho form addHaoFengGuanLi.jsp dự án cũ.
 * Tháng dạng MMYYYY (giống regex kiểm tra của bản cũ).
 */
@Data
public class PaHaoFengAddRequest {

    @NotBlank
    private String postGradeNo;

    @NotBlank
    private String payStep;

    @NotBlank
    @Pattern(regexp = "^(0[1-9]|1[0-2])(19[7-9]\\d|2\\d{3})$")
    private String startMonth;

    @Pattern(regexp = "^((0[1-9]|1[0-2])(19[7-9]\\d|2\\d{3}))?$")
    private String endMonth;

    private BigDecimal basePay;

    @Pattern(regexp = "^[01]$")
    private String activity = "1";
}
