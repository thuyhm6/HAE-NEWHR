package com.ait.ar.attendanceSettings.service;

import com.ait.ar.attendanceSettings.dto.ArAttendanceEmpSpecialDto;
import com.ait.ar.attendanceSettings.dto.ArAttendanceEmpSpecialSaveRequest;
import com.ait.exception.BusinessException;
import com.ait.sy.sys.dto.DataTablesResponse;

import java.util.List;

/**
 * Quản lý phép thêm cho nhân viên (Nghỉ bổ sung đặc biệt - APPLY_TYPE_CODE = 29).
 * Port từ ArAttendanceEmpSpecialSer dự án cũ.
 */
public interface ArAttendanceEmpSpecialService {

    DataTablesResponse<ArAttendanceEmpSpecialDto> getPageList(ArAttendanceEmpSpecialDto params, int draw);

    ArAttendanceEmpSpecialDto getById(String id);

    /**
     * Thêm mới (id rỗng) hoặc cập nhật. Lỗi nghiệp vụ ném BusinessException với errorCode = message key
     * (ar.attendanceEmpSpecial.alert.*).
     */
    void save(ArAttendanceEmpSpecialSaveRequest request) throws BusinessException;

    int delete(List<String> ids);
}
