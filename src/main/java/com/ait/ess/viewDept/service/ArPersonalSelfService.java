package com.ait.ess.viewDept.service;

import com.ait.ess.viewDept.dto.ArPersonalSelfDetailDto;
import com.ait.ess.viewDept.dto.ArPersonalSelfDto;
import com.ait.ess.viewDept.dto.ArPersonalSelfSumDto;

import java.util.List;

public interface ArPersonalSelfService {
    List<ArPersonalSelfDto> getSummaryList(ArPersonalSelfDto params);
    List<ArPersonalSelfDto> getItemList();

    /** Tổng hợp cột cố định (port viewArPersonalList dự án cũ) của chính người đăng nhập. */
    List<ArPersonalSelfSumDto> getSummaryFixed(ArPersonalSelfSumDto params);
    List<ArPersonalSelfDetailDto> getDetailList(ArPersonalSelfDetailDto params);
}
