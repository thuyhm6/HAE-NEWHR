package com.ait.ess.viewDept.service;

import com.ait.ess.viewDept.dto.OtApplyPersonalSelfDetailDto;
import com.ait.ess.viewDept.dto.OtApplyPersonalSelfDto;
import com.ait.ess.viewDept.dto.OtApplyPersonalSelfSumDto;

import java.util.List;

public interface OtApplyPersonalSelfService {
    List<OtApplyPersonalSelfDto> getSummaryList(OtApplyPersonalSelfDto params);
    List<OtApplyPersonalSelfDto> getItemList();

    /** Tổng hợp giờ tăng ca theo loại ngày (port viewOtApplyPersonalList dự án cũ). */
    List<OtApplyPersonalSelfSumDto> getSummaryFixed(OtApplyPersonalSelfSumDto params);
    List<OtApplyPersonalSelfDetailDto> getDetailList(OtApplyPersonalSelfDetailDto params);
}
