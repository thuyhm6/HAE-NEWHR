package com.ait.ar.attendanceSettings.mapper;

import java.util.List;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import com.ait.ar.attendanceSettings.dto.ArStaItemDto;
import com.ait.ar.attendanceSettings.dto.ArStaItemParamDto;
import com.ait.ar.attendanceSettings.dto.ArStaItemParamSaveRequest;

/** Thông số hạng mục tổng hợp (AR_STA_ITEM_PARAM) theo công ty đăng nhập. */
@Mapper
public interface ArStaItemParamMapper {

    List<ArStaItemParamDto> selectParamList(@Param("itemName") String itemName);

    ArStaItemParamDto selectParamByNo(@Param("paramNo") String paramNo);

    /** Hạng mục tổng hợp chưa có thông số ở công ty hiện tại (combobox khi thêm). */
    List<ArStaItemDto> selectAvailableItems();

    int countDuplicate(@Param("itemNo") String itemNo, @Param("paramNo") String paramNo);

    int insertParam(@Param("req") ArStaItemParamSaveRequest request);

    int updateParam(@Param("req") ArStaItemParamSaveRequest request);

    /** Cột STA_ITEM_ID đã tồn tại trong bảng AR_SUMMARY_&lt;CPNY_ID&gt; = đang dùng. */
    int countSummaryColumn(@Param("paramNo") String paramNo);

    int deactivateParam(@Param("paramNo") String paramNo);

    int updateCalOrder(@Param("paramNo") String paramNo, @Param("calOrder") Integer calOrder);
}
