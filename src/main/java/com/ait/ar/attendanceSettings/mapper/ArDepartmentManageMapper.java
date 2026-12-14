package com.ait.ar.attendanceSettings.mapper;

import java.util.List;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import com.ait.ar.attendanceSettings.dto.ArDepartmentManageDto;
import com.ait.ar.attendanceSettings.dto.ArDepartmentManageSaveItem;
import com.ait.ar.attendanceSettings.dto.ArDepartmentManageUnifyRequest;

/**
 * Quản lý khóa chấm công phòng ban (AR_DEPARTMENT_MANAGE) - port sqlAttendanceKeeper.xml dự án cũ.
 */
@Mapper
public interface ArDepartmentManageMapper {

    List<ArDepartmentManageDto> selectList(@Param("lockDate") String lockDate,
                                           @Param("deptNo") String deptNo,
                                           @Param("sonFlag") boolean sonFlag);

    int updateFlags(@Param("item") ArDepartmentManageSaveItem item);

    int updateUnify(@Param("req") ArDepartmentManageUnifyRequest request);
}
