package com.ait.ar.attendanceSettings.service;

import com.ait.ar.attendanceSettings.dto.ArStatisticDateParamDto;
import com.ait.ar.attendanceSettings.dto.ArStatisticDateParamSaveRequest;

import com.ait.exception.ValidationException;

import java.util.List;

/** Tham số khoảng thời gian theo công ty (viewCycleParameter) - port từ CycleSer dự án cũ. */
public interface ArStatisticDateParamService {

    List<ArStatisticDateParamDto> getParamList(String aliasName);

    ArStatisticDateParamDto getParam(String paramNo);

    /** Tên công ty đăng nhập (form thêm mới). */
    String getCurrentCompanyName();

    /** @return false nếu trùng khoảng thời gian trong cùng công ty (checkCycleUnique). */
    boolean saveParam(ArStatisticDateParamSaveRequest request) throws ValidationException;

    void deleteParam(String paramNo);
}
