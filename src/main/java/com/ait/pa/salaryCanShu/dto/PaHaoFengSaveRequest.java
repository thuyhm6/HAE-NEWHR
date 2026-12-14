package com.ait.pa.salaryCanShu.dto;

import lombok.Data;

import javax.validation.Valid;
import javax.validation.constraints.NotEmpty;
import javax.validation.constraints.NotNull;
import javax.validation.constraints.Pattern;
import java.math.BigDecimal;
import java.util.List;

/**
 * Lưu các dòng bậc lương đã tick trên lưới (thay cho jsonData của nút "Lưu" bản cũ -
 * updateHaoFengSheZhiInfo). Chỉ sửa tháng bắt đầu/kết thúc và lương cơ bản như bản cũ.
 */
@Data
public class PaHaoFengSaveRequest {

    @NotEmpty
    @Valid
    private List<Item> items;

    @Data
    public static class Item {
        @NotNull
        private Long seq;

        @NotNull
        @Pattern(regexp = "^(0[1-9]|1[0-2])(19[7-9]\\d|2\\d{3})$")
        private String startMonth;

        @Pattern(regexp = "^((0[1-9]|1[0-2])(19[7-9]\\d|2\\d{3}))?$")
        private String endMonth;

        private BigDecimal basePay;
    }
}
