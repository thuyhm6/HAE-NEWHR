package com.ait.ar.attendanceSettings.dto;

import lombok.Data;

/** Mã tham chiếu dùng trong công thức (ATT_ITEM.xxx / STA_ITEM.xxx) và tên hiển thị. */
@Data
public class ArFormulaCodeDto {
    private String code;
    private String name;
}
