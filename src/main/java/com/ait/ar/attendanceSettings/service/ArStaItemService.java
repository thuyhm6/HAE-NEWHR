package com.ait.ar.attendanceSettings.service;

import java.util.List;

import com.ait.ar.attendanceSettings.dto.ArStaItemDto;
import com.ait.ar.attendanceSettings.dto.ArStaItemSaveRequest;
import com.ait.exception.ValidationException;

/** Hạng mục tổng hợp (AR_STA_ITEM) - màn viewSummaryItem. */
public interface ArStaItemService {

    List<ArStaItemDto> getItemList(String itemName);

    ArStaItemDto getItem(String itemNo);

    /** @return false nếu trùng ID hạng mục tổng hợp. */
    boolean saveItem(ArStaItemSaveRequest request) throws ValidationException;

    /** @return false nếu hạng mục đang được dùng ở Thông số hạng mục tổng hợp. */
    boolean deleteItem(String itemNo);
}
