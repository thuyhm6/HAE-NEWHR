package com.ait.hrm.home.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * 1 dòng bảng thống kê nhân sự trên trang chủ HRM (port từ main_hub.jsp):
 * type = TOTAL (tổng) | INCUMBENCY (đang làm việc) | QUIT (nghỉ việc) | NEW (mới vào).
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class HrmHomeEmpStatDto {
    private String type;
    private int lastYear;
    private int lastMonth;
    private int currMonth;
}
