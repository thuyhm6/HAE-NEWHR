package com.ait.ar.attendanceSettings.service;

import com.ait.ar.attendanceSettings.dto.ArItemDto;
import com.ait.ar.attendanceSettings.dto.ArItemSaveRequest;
import com.ait.exception.ValidationException;

import java.util.List;

/** Hạng mục chấm công (viewItem) - port từ ItemsSer dự án cũ. */
public interface ArItemService {

    List<ArItemDto> getItemList(String itemName);

    /** Chi tiết + tên đa ngôn ngữ. */
    ArItemDto getItem(String itemNo);

    /** @return false nếu trùng mã hạng mục (ITEM_ID). */
    boolean saveItem(ArItemSaveRequest request) throws ValidationException;

    /** @return false nếu hạng mục đang được dùng ở tham số (không xóa). */
    boolean deleteItem(String itemNo);
}
