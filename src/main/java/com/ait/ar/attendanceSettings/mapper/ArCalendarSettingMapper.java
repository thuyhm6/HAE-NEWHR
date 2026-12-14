package com.ait.ar.attendanceSettings.mapper;

import java.util.List;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import com.ait.ar.attendanceSettings.dto.ArCalendarFileDto;
import com.ait.ar.attendanceSettings.dto.ArCompanyCalendarDayDto;
import com.ait.ar.attendanceSettings.dto.ArShiftSettingDto;
import com.ait.ar.attendanceSettings.dto.ArStatutoryHolidayDto;

/**
 * Ngày lễ pháp định (viewStatutoryHolidays) + Lịch công ty (viewCompanyCalendar) trên bảng AR_CALENDER.
 * cpnyId/adminID/adminIP/lang do LanguageParameterInterceptor tự inject.
 */
@Mapper
public interface ArCalendarSettingMapper {

    // ===== Ngày lễ pháp định =====
    List<ArStatutoryHolidayDto> selectStatutoryHolidays(@Param("year") String year);

    ArStatutoryHolidayDto selectStatutoryHoliday(@Param("ddate") String ddate);

    /** Ca "Nghỉ ngơi" được phép chọn cho ngày lễ (theo công ty). */
    List<ArShiftSettingDto> selectRestShifts();

    int updateStatutoryHoliday(@Param("ddate") String ddate, @Param("typeId") String typeId,
            @Param("shiftNo") String shiftNo, @Param("remark") String remark);

    int resetStatutoryHoliday(@Param("ddate") String ddate);

    // ===== Lịch công ty =====
    List<ArCompanyCalendarDayDto> selectCompanyCalendarMonth(@Param("arMonth") String arMonth);

    List<ArShiftSettingDto> selectShiftOptions();

    void callAddCalendarDate(@Param("fromDate") String fromDate, @Param("toDate") String toDate,
            @Param("workShift") String workShift, @Param("restShift") String restShift);

    int insertShiftChangeByCompany(@Param("dateKey") String dateKey);

    int updateClassCalendarDay(@Param("dateKey") String dateKey, @Param("workdayflag") Integer workdayflag,
            @Param("typeId") String typeId, @Param("shiftNo") String shiftNo);

    int updatePersonalScheduleDay(@Param("dateKey") String dateKey, @Param("shiftNo") String shiftNo);

    int updateCompanyCalendarDay(@Param("dateKey") String dateKey, @Param("workdayflag") Integer workdayflag,
            @Param("typeId") String typeId, @Param("shiftNo") String shiftNo);

    // ===== File đính kèm (ESS_FILE) =====
    List<ArCalendarFileDto> selectCalendarFiles(@Param("applyType") String applyType, @Param("applyNo") String applyNo);

    int deactivateCalendarFile(@Param("fileNo") String fileNo, @Param("applyType") String applyType);
}
