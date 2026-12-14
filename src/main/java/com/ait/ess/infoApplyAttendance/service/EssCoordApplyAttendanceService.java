package com.ait.ess.infoApplyAttendance.service;

import com.ait.ess.infoApplyAttendance.dto.EssCoordApplyAttendanceDto;

import java.util.List;

public interface EssCoordApplyAttendanceService {
    List<EssCoordApplyAttendanceDto> getList(EssCoordApplyAttendanceDto dto);
}
