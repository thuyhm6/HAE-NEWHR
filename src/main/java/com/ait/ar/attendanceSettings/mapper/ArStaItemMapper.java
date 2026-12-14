package com.ait.ar.attendanceSettings.mapper;

import java.util.List;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import com.ait.ar.attendanceSettings.dto.ArStaItemDto;

/** Hạng mục tổng hợp (AR_STA_ITEM). */
@Mapper
public interface ArStaItemMapper {

    List<ArStaItemDto> selectItemList(@Param("itemName") String itemName);

    ArStaItemDto selectItemByNo(@Param("itemNo") String itemNo);

    int countStaItemId(@Param("staItemId") String staItemId, @Param("itemNo") String itemNo);

    int insertItem(@Param("itemNo") String itemNo, @Param("staItemId") String staItemId);

    int updateItem(@Param("itemNo") String itemNo, @Param("staItemId") String staItemId);

    int countParamByItemNo(@Param("itemNo") String itemNo);

    int deactivateItem(@Param("itemNo") String itemNo);
}
