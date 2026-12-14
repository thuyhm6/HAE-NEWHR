package com.ait.ar.attendanceMintenance.dto;

import lombok.Data;

import java.util.List;

/** Kết quả tải lịch cá nhân 1 tháng: thông tin nhân viên (trống khi sửa cho nhiều NV) + danh sách ngày. */
@Data
public class ArEmpCalendarMonthDto {
    private ArShiftEmpDto employee;
    private List<ArEmpCalendarDayDto> days;
}
