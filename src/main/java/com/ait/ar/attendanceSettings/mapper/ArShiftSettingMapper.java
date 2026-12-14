package com.ait.ar.attendanceSettings.mapper;

import com.ait.ar.attendanceSettings.dto.ArShiftSettingDto;
import com.ait.ar.attendanceSettings.dto.ArShiftSettingParamDto;
import com.ait.ar.attendanceSettings.dto.ArShiftSettingSaveRequest;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

/** AR_SHIFT010 / AR_SHIFT020 cho màn viewShift - port từ sqlShift.xml (ar.shift) dự án cũ. */
@Mapper
public interface ArShiftSettingMapper {

    List<ArShiftSettingDto> selectShiftList();

    ArShiftSettingDto selectShiftByNo(@Param("shiftNo") String shiftNo);

    List<ArShiftSettingParamDto> selectShiftParams(@Param("shiftNo") String shiftNo);

    /** getShiftCheckShiftId: trùng SHIFT_ID trong công ty (loại trừ shiftNo khi sửa). */
    int countShiftId(@Param("shiftId") String shiftId, @Param("shiftNo") String shiftNo);

    int insertShift(@Param("shiftNo") String shiftNo, @Param("req") ArShiftSettingSaveRequest req,
            @Param("shiftShortName") String shiftShortName);

    int insertShiftParam(@Param("shiftNo") String shiftNo, @Param("p") ArShiftSettingSaveRequest.ParamItem p);

    int updateShift(@Param("shiftNo") String shiftNo, @Param("req") ArShiftSettingSaveRequest req,
            @Param("shiftShortName") String shiftShortName);

    int deactivateShift(@Param("shiftNo") String shiftNo);

    int deactivateShiftParams(@Param("shiftNo") String shiftNo);
}
