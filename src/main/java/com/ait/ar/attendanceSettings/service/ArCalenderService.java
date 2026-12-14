package com.ait.ar.attendanceSettings.service;

import com.ait.ar.attendanceSettings.dto.ArCalenderDto;
import com.ait.ar.attendanceSettings.dto.ArCalenderGroupDto;
import com.ait.ar.attendanceSettings.dto.ArEmpCalenderDto;
import java.util.List;

public interface ArCalenderService {


    // --- Class Calendar ---

    List<ArCalenderGroupDto> getGroupCalendarMonth(int year, int month, String groupId);

    ArCalenderGroupDto getGroupCalendarDetail(String arDateStr, String groupId);

    void saveGroupCalendarBatch(String startDate, String endDate, String groupId, String workShift, String restShift);

    void updateGroupCalendarSingle(ArCalenderGroupDto dto);

    // --- Emp Calendar ---

    List<ArEmpCalenderDto> getEmpCalendarMonth(int year, int month, String personId);

    void saveEmpCalendarDay(ArEmpCalenderDto dto);

    ArEmpCalenderDto getEmpScheduleDetail(String personId, String arDateStr);
}
