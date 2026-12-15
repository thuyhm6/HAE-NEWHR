package com.ait.hrm.empinfo.mapper;

import com.ait.hrm.empinfo.dto.TempEmpInfoDto;
import com.ait.hrm.empinfo.dto.TempEmpInfoSaveRequest;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

/**
 * Sự việc đặc biệt (HR_SPECIAL_MATTER) cho trang /hrm/empinfo/viewTempEmpInfoList - port các select/insert/update
 * "viewSpecialMatter", "insertSpecialMatter", "editSpecialMatter", "deleteSpecialMatter" (hrm/sqlEmpInfo.xml) dự án cũ.
 */
@Mapper
public interface HrTempEmpInfoMapper {

    List<TempEmpInfoDto> selectList(TempEmpInfoDto params);

    TempEmpInfoDto selectBySpecialNo(@Param("specialNo") String specialNo);

    /** Giá trị tiếp theo của HR_SPECIAL_MATTER_SEQ. */
    String selectNextSpecialNo();

    /** Thêm mới; request.specialNo phải được gán trước (selectNextSpecialNo). */
    int insert(TempEmpInfoSaveRequest request);

    int update(TempEmpInfoSaveRequest request);

    /** Xóa mềm (ACTIVITY = 0) như bản cũ. */
    int softDelete(@Param("specialNo") String specialNo);
}
