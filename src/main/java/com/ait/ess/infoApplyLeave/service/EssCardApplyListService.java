package com.ait.ess.infoApplyLeave.service;

import com.ait.ess.infoApplyLeave.dto.EssCardApplyListDto;

import java.util.List;

public interface EssCardApplyListService {
    List<EssCardApplyListDto> getMyList(EssCardApplyListDto dto);

    /** Hủy đơn chấm công bất thường của chính NV - port InfoApplyLeaveDaoImpl#delApplyLeaveInfo dự án cũ. */
    int cancelMyList(List<String> applyNos) throws com.ait.exception.BusinessException;
}
