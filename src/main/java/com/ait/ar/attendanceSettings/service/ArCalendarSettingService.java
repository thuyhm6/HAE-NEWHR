package com.ait.ar.attendanceSettings.service;

import java.util.List;

import org.springframework.web.multipart.MultipartFile;

import com.ait.ar.attendanceSettings.dto.ArCalendarFileDto;
import com.ait.ar.attendanceSettings.dto.ArCompanyCalendarBatchRequest;
import com.ait.ar.attendanceSettings.dto.ArCompanyCalendarDayDto;
import com.ait.ar.attendanceSettings.dto.ArCompanyCalendarUpdateRequest;
import com.ait.ar.attendanceSettings.dto.ArShiftSettingDto;
import com.ait.ar.attendanceSettings.dto.ArStatutoryHolidayDto;
import com.ait.ar.attendanceSettings.dto.ArStatutoryHolidaySaveRequest;
import com.ait.exception.ValidationException;

/** Ngày lễ pháp định + Lịch công ty (AR_CALENDER). */
public interface ArCalendarSettingService {

    List<ArStatutoryHolidayDto> getStatutoryHolidays(String year);

    ArStatutoryHolidayDto getStatutoryHoliday(String ddate);

    List<ArShiftSettingDto> getRestShifts();

    /** @return false nếu ngày chưa có trong AR_CALENDER (chưa tạo lịch công ty). */
    boolean saveStatutoryHoliday(ArStatutoryHolidaySaveRequest request);

    boolean deleteStatutoryHoliday(String ddate);

    List<ArCompanyCalendarDayDto> getCompanyCalendarMonth(int year, int month);

    List<ArShiftSettingDto> getShiftOptions();

    void addCompanyCalendar(ArCompanyCalendarBatchRequest request) throws ValidationException;

    int updateCompanyCalendar(ArCompanyCalendarUpdateRequest request);

    List<ArCalendarFileDto> getCalendarFiles();

    void uploadCalendarFile(MultipartFile file) throws ValidationException;

    void deleteCalendarFiles(List<String> fileNos);
}
