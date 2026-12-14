package com.ait.ar.attendanceSettings.mapper;

import com.ait.ar.attendanceSettings.dto.ArApplyTypeDto;
import com.ait.ar.attendanceSettings.dto.ArItemParamDto;
import com.ait.ar.attendanceSettings.dto.ArItemParamSaveRequest;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

/** AR_ITEM_PARAM - port từ sqlItem.xml (ar.item) dự án cũ. */
@Mapper
public interface ArItemParamMapper {

    /** getItemParamList: tham số nhóm mặc định của công ty đăng nhập (lọc theo tên hạng mục). */
    List<ArItemParamDto> selectParamList(@Param("itemName") String itemName);

    /** getItemParameterList: tham số của 1 hạng mục trong công ty đăng nhập. */
    List<ArItemParamDto> selectParamListByItem(@Param("itemNo") String itemNo);

    ArItemParamDto selectParamByNo(@Param("arParamNo") String arParamNo);

    /** checkForItemParamUnique: ITEM_NO + CPNY_ID + GROUP_NO('constant'). */
    int countDuplicate(@Param("itemNo") String itemNo, @Param("arParamNo") String arParamNo);

    int insertParam(@Param("req") ArItemParamSaveRequest req);

    int updateParam(@Param("req") ArItemParamSaveRequest req);

    int deleteParam(@Param("arParamNo") String arParamNo);

    /** getApplyList: loại đơn (con của 16413 theo công ty hoặc con của 20534). */
    List<ArApplyTypeDto> selectApplyTypes();

    /** Hạng mục có tham số trong công ty (combobox màn tra cứu chấm công). */
    List<ArItemParamDto> selectArItemOptions(@Param("type") String type);
}
