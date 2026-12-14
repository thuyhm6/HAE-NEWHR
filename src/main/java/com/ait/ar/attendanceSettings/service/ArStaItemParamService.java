package com.ait.ar.attendanceSettings.service;

import java.util.List;

import com.ait.ar.attendanceSettings.dto.ArStaItemDto;
import com.ait.ar.attendanceSettings.dto.ArStaItemParamDto;
import com.ait.ar.attendanceSettings.dto.ArStaItemParamSaveRequest;

/** Thông số hạng mục tổng hợp (AR_STA_ITEM_PARAM) - màn viewSummaryParamItem. */
public interface ArStaItemParamService {

    List<ArStaItemParamDto> getParamList(String itemName);

    ArStaItemParamDto getParam(String paramNo);

    List<ArStaItemDto> getAvailableItems();

    /** @return false nếu hạng mục đã có thông số ở công ty hiện tại. */
    boolean saveParam(ArStaItemParamSaveRequest request);

    /** @return false nếu hạng mục đã được dùng (cột trong AR_SUMMARY_&lt;CPNY&gt;). */
    boolean deleteParam(String paramNo);

    /** Đổi thứ tự tính (CAL_ORDER) giữa 2 thông số. */
    boolean swapOrder(String paramNo, String otherParamNo);
}
