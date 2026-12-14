package com.ait.ar.attendanceMintenance.mapper;

import com.ait.ar.attendanceMintenance.dto.ArEmpCalendarDayDto;
import com.ait.ar.attendanceMintenance.dto.ArEmpShiftExportDto;
import com.ait.ar.attendanceMintenance.dto.ArEmpShiftOptionDto;
import com.ait.ar.attendanceMintenance.dto.ArShiftEmpDto;
import org.apache.ibatis.annotations.Mapper;

import java.util.List;
import java.util.Map;

/**
 * Mapper cho màn hình xếp ca (/ar/attendanceMintenance/addEmpShiftView) và lịch cá nhân
 * (/ar/attendanceMintenance/viewEmpCalendar). cpnyId / adminID / adminIP / lang do
 * LanguageParameterInterceptor tự inject vào Map tham số.
 */
@Mapper
public interface ArEmpShiftMapper {

    // ---------- Xếp ca ----------

    /** Ca làm đang dùng (AR_SHIFT010.ACTIVITY = 1), sắp theo mã ca. Tham số: orderByShortName (Y/N). */
    List<ArEmpShiftOptionDto> selectShiftList(Map<String, Object> params);

    /** Nhóm động (AR_DYNAMIC_GROUP). */
    List<ArEmpShiftOptionDto> selectDynamicGroupList(Map<String, Object> params);

    /** Popup chọn nhân viên. Tham số: keyword, deptNo, includeLeft, leftFromDate, leftEndDate (dd/MM/yyyy). */
    List<ArShiftEmpDto> selectEmployeeList(Map<String, Object> params);

    /** Gọi AR_ADD_SCHEDULE_P. Tham số: type, shiftId, fromDate, toDate (YYYY-MM-DD), shift (mã ca nối '-'). */
    void callAddSchedule(Map<String, Object> params);

    /** Số nhân viên của phòng ban còn làm tới ngày bắt đầu. Tham số: deptNo, includeSubDept, fromDate (dd/MM/yyyy). */
    int countEmpByDept(Map<String, Object> params);

    /** Số nhân viên của nhóm động. Tham số: dynamicGroupNo. */
    int countEmpByDynamicGroup(Map<String, Object> params);

    /** Dữ liệu xuất Excel lịch xếp ca. Tham số: fromDate, toDate (dd/MM/yyyy). */
    List<ArEmpShiftExportDto> selectShiftExportList(Map<String, Object> params);

    // ---------- Lịch cá nhân ----------

    /** Loại ngày cho ô chọn trên lịch (DATATYPE của AR_SHIFT010 + 1442 + 90000425). */
    List<ArEmpShiftOptionDto> selectDateTypeList(Map<String, Object> params);

    /** Thông tin nhân viên. Tham số: personId. */
    ArShiftEmpDto selectEmpInfo(Map<String, Object> params);

    /** Lịch cá nhân 1 kỳ công. Tham số: personId (có thể trống), arMonth (YYYYMM), statPersonId. */
    List<ArEmpCalendarDayDto> selectEmpCalendarList(Map<String, Object> params);

    /** Ghi nhận thay đổi ca để tính lại công (ngày đã qua, trong 2 tháng gần nhất). */
    int insertArShiftChange(Map<String, Object> params);

    /** Xóa lịch xếp ca chưa khóa của nhân viên trong ngày. Tham số: personId, ddateStr. */
    int deleteEmpSchedule(Map<String, Object> params);

    /** Thêm lịch xếp ca. Tham số: personId, ddateStr, shiftNo, dateType. */
    int insertEmpSchedule(Map<String, Object> params);
}
