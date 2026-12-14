package com.ait.ar.attendanceSettings.service;

import com.ait.ar.attendanceSettings.dto.ArApplyTypeDto;
import com.ait.ar.attendanceSettings.dto.ArItemParamDto;
import com.ait.ar.attendanceSettings.dto.ArItemParamSaveRequest;

import java.util.List;

/** Tham số hạng mục chấm công (viewItemParamList, viewItemParameter) - port từ ItemsSer dự án cũ. */
public interface ArItemParamService {

    List<ArItemParamDto> getParamList(String itemName);

    List<ArItemParamDto> getParamListByItem(String itemNo);

    ArItemParamDto getParam(String arParamNo);

    List<ArApplyTypeDto> getApplyTypes();

    /** @return false nếu hạng mục đã có tham số trong công ty (checkForItemParamUnique). */
    boolean saveParam(ArItemParamSaveRequest request);

    void deleteParam(String arParamNo);

    List<ArItemParamDto> getArItemOptions(String type);
}
