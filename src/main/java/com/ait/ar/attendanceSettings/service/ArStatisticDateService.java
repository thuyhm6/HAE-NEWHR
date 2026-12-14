package com.ait.ar.attendanceSettings.service;

import com.ait.ar.attendanceSettings.dto.ArStatisticDateDto;
import com.ait.ar.attendanceSettings.dto.ArStatisticDateSaveRequest;

import com.ait.exception.ValidationException;

import java.util.List;

/** Khoảng thời gian chấm công (viewCycle) - port từ CycleSer dự án cũ. */
public interface ArStatisticDateService {

    List<ArStatisticDateDto> getCycleList(String statName);

    /** Chi tiết + tên đa ngôn ngữ. */
    ArStatisticDateDto getCycle(String statNo);

    /** Thêm (statNo rỗng) hoặc sửa. */
    void saveCycle(ArStatisticDateSaveRequest request) throws ValidationException;

    /** @return false nếu đang được AR_STATISTIC_DATE_PARAM sử dụng (không xóa). */
    boolean deleteCycle(String statNo);
}
