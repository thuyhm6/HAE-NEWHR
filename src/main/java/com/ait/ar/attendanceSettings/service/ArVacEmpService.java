package com.ait.ar.attendanceSettings.service;

import com.ait.ar.attendanceSettings.dto.ArVacEmpDto;

import java.util.List;
import java.util.Map;

public interface ArVacEmpService {
    List<ArVacEmpDto> getVacEmpList(ArVacEmpDto params);

    /** Lưu các dòng đã sửa (vacationNo, addVac, remark). */
    void saveVacInfo(List<Map<String, Object>> items) throws com.ait.exception.BusinessException;

    /** Thanh toán phép năm trước theo kế hoạch trả lương. */
    void executeVacClear(String clearYear, String payScheduleNo) throws com.ait.exception.BusinessException;
}
