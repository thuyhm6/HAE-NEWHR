package com.ait.ar.attendanceSettings.service;

import com.ait.ar.attendanceSettings.dto.ArShiftSettingDto;
import com.ait.ar.attendanceSettings.dto.ArShiftSettingParamDto;
import com.ait.ar.attendanceSettings.dto.ArShiftSettingSaveRequest;
import com.ait.exception.ValidationException;

import java.util.List;

/** Ca làm việc (viewShift) - port từ ShiftSer dự án cũ. */
public interface ArShiftSettingService {

    List<ArShiftSettingDto> getShiftList();

    /** Chi tiết ca + tên đa ngôn ngữ + tham số ca. */
    ArShiftSettingDto getShift(String shiftNo);

    List<ArShiftSettingParamDto> getShiftParams(String shiftNo);

    /** @return false nếu trùng mã ca (SHIFT_ID) trong công ty. */
    boolean saveShift(ArShiftSettingSaveRequest request) throws ValidationException;

    /** Xóa mềm ca và tham số ca (ACTIVITY = 0). */
    void deleteShift(String shiftNo);
}
