package com.ait.ar.attendanceSettings.mapper;

import com.ait.ar.attendanceSettings.dto.ArItemDto;
import com.ait.ar.attendanceSettings.dto.ArItemSaveRequest;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

/** AR_ITEM - port từ sqlItem.xml (ar.item) dự án cũ. */
@Mapper
public interface ArItemMapper {

    List<ArItemDto> selectItemList(@Param("itemName") String itemName);

    ArItemDto selectItemByNo(@Param("itemNo") String itemNo);

    /** checkItemInfoUnique: trùng ITEM_ID (loại trừ itemNo khi sửa). */
    int countItemId(@Param("itemId") String itemId, @Param("itemNo") String itemNo);

    int insertItem(@Param("itemNo") String itemNo, @Param("req") ArItemSaveRequest req);

    int updateItem(@Param("itemNo") String itemNo, @Param("req") ArItemSaveRequest req);

    /** checkForItemDelete: số tham số (AR_ITEM_PARAM) đang dùng hạng mục. */
    int countParamByItemNo(@Param("itemNo") String itemNo);

    int deleteItem(@Param("itemNo") String itemNo);
}
