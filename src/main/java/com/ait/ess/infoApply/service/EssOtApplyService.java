package com.ait.ess.infoApply.service;

import com.ait.ess.infoApply.dto.EssOtApplyListDto;

import java.util.List;
import java.util.Map;

public interface EssOtApplyService {
    Map<String, Object> getOtDateInfo(String applyDate);
    Map<String, Object> getOtDuration(String applyOtDate, String otFromTime, String otToTime, String deductYn);
    List<EssOtApplyListDto> getMyOtApplyList(EssOtApplyListDto dto);
    /**
     * Hủy đơn tăng ca của chính NV (delPOvertimeApplyInBatch bản cũ). personId = NV đăng nhập.
     * Lỗi nghiệp vụ ném BusinessException(errorCode = message key).
     */
    int cancelMyOtApplyList(List<String> applyNos, String personId) throws com.ait.exception.BusinessException;

    List<EssOtApplyListDto> getMyOtApplyOverList(EssOtApplyListDto dto);
    /** Hủy đơn tăng ca vượt của chính NV (delOtOverApplyInBatch bản cũ). */
    int cancelMyOtApplyOverList(List<String> applyNos, String personId) throws com.ait.exception.BusinessException;
    Map<String, Object> getHrDeptManager();
}
