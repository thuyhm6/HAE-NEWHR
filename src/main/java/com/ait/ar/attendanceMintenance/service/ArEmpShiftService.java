package com.ait.ar.attendanceMintenance.service;

import com.ait.ar.attendanceMintenance.dto.ArEmpCalendarMonthDto;
import com.ait.ar.attendanceMintenance.dto.ArEmpCalendarSaveRequest;
import com.ait.ar.attendanceMintenance.dto.ArEmpShiftOptionDto;
import com.ait.ar.attendanceMintenance.dto.ArEmpShiftSaveRequest;
import com.ait.ar.attendanceMintenance.dto.ArShiftEmpDto;
import com.ait.exception.ValidationException;
import org.apache.poi.ss.usermodel.Workbook;

import java.util.List;

/**
 * Xếp ca nhân viên (/ar/attendanceMintenance/addEmpShiftView) và lịch cá nhân có thể sửa
 * (/ar/attendanceMintenance/viewEmpCalendar) - port EmpShiftCtroller / EmpCalendarCtroller dự án cũ.
 */
public interface ArEmpShiftService {

    /** Ca làm đang dùng. orderByShortName = true: sắp theo SHIFT_SHORTNAME (ô chọn ca trên lịch cá nhân). */
    List<ArEmpShiftOptionDto> getShiftList(boolean orderByShortName);

    List<ArEmpShiftOptionDto> getDynamicGroupList();

    List<ArShiftEmpDto> getEmployeeList(String keyword, String deptNo, boolean includeLeft, String leftFromDate,
            String leftEndDate);

    /**
     * Xếp ca theo nhân viên / phòng ban / nhóm động / tổ (gọi AR_ADD_SCHEDULE_P).
     *
     * @return số nhân viên đã xếp ca (null với kiểu CLASS - bản cũ không đếm)
     */
    Integer saveEmpShift(ArEmpShiftSaveRequest request) throws ValidationException;

    /** Workbook (.xlsx) lịch xếp ca trong khoảng ngày (dd/MM/yyyy) - controller ghi ra response. */
    Workbook buildShiftExportWorkbook(String fromDate, String toDate) throws ValidationException;

    List<ArEmpShiftOptionDto> getDateTypeList();

    /**
     * Lịch cá nhân 1 kỳ công.
     *
     * @param personId nhân viên cần xem; trống = người đăng nhập
     * @param noEmp    true = chế độ "Sửa cho nhiều NV" (lịch không gắn nhân viên)
     */
    ArEmpCalendarMonthDto getEmpCalendar(int year, int month, String personId, boolean noEmp, String loginPersonId);

    /** Lưu ca / loại ngày cho các ngày đã chọn của 1 hoặc nhiều nhân viên. */
    void saveEmpCalendar(ArEmpCalendarSaveRequest request);
}
