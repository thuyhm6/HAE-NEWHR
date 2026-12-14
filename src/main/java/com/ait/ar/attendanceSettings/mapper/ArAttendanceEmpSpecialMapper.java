package com.ait.ar.attendanceSettings.mapper;

import com.ait.ar.attendanceSettings.dto.ArAttendanceEmpSpecialDto;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;
import java.util.Map;

@Mapper
public interface ArAttendanceEmpSpecialMapper {

    List<ArAttendanceEmpSpecialDto> selectListPage(ArAttendanceEmpSpecialDto params);

    int countList(ArAttendanceEmpSpecialDto params);

    ArAttendanceEmpSpecialDto selectById(@Param("id") String id);

    int countEmp(@Param("empId") String empId);

    /** params: empId, startDate, endDate, id (bỏ qua chính bản ghi đang sửa). */
    int countOverlap(Map<String, Object> params);

    /** params: empId, startDate, endDate, allowDays. */
    int insert(Map<String, Object> params);

    /** params: id, empId, startDate, endDate, allowDays. */
    int update(Map<String, Object> params);

    int deleteById(@Param("id") String id);

    /** Nhân viên có được dùng phép code 29 tại ngày leaveDate (YYYY-MM-DD, rỗng = hôm nay). */
    int countValidByPerson(@Param("personId") String personId, @Param("leaveDate") String leaveDate);

    /** Hạn mức hiệu lực tại leaveDate: ID, ALLOW_DAYS, USED_DAYS (không tính đơn excludeApplyNo). */
    Map<String, Object> selectQuotaByPerson(@Param("personId") String personId, @Param("leaveDate") String leaveDate,
                                            @Param("excludeApplyNo") String excludeApplyNo);

    /** Số ngày của 1 lần xin phép code 29 (leaveFrom/leaveTo: YYYY-MM-DD HH24:MI). cpnyId được interceptor inject. */
    String selectSpecialLeaveDays(@Param("personId") String personId, @Param("leaveFrom") String leaveFrom,
                                  @Param("leaveTo") String leaveTo);
}
