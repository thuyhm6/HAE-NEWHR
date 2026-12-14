package com.ait.ar.attendanceSettings.mapper;

import java.util.List;
import java.util.Map;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import com.ait.ar.attendanceSettings.dto.ArSupervisorDeptDto;
import com.ait.ar.attendanceSettings.dto.ArSupervisorDto;

/**
 * Người chấm công (AR_SUPERVISOR / AR_SUPERVISOR_INFO) - port sqlAttendanceKeeper.xml dự án cũ.
 */
@Mapper
public interface ArSupervisorMapper {

    List<ArSupervisorDto> selectKeeperList(@Param("keyword") String keyword,
                                           @Param("deptNo") String deptNo,
                                           @Param("empOffice") String empOffice);

    List<ArSupervisorDeptDto> selectDeptTree(@Param("personId") String personId);

    int countSupervisor(@Param("personId") String personId);

    int insertSupervisor(@Param("personId") String personId);

    int updateSupervisor(@Param("personId") String personId);

    int deleteSupervisor(@Param("personId") String personId);

    int deleteSupervisorInfo(@Param("personId") String personId);

    int insertSupervisorInfo(@Param("personId") String personId, @Param("deptNo") String deptNo);

    /** Phòng ban được phân quyền cho user đăng nhập - nhiều màn hình ESS/HRM dùng chung. */
    List<Map<String, Object>> getAuthorizedDepartments();
}
