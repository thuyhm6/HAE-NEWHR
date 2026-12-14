package com.ait.ess.arConfirm.service;

import com.ait.ess.arConfirm.dto.EssLeaveConfirmDto;
import com.ait.sy.sys.dto.DataTablesResponse;

import java.util.List;

public interface EssLeaveConfirmService {

    DataTablesResponse<EssLeaveConfirmDto> getPageList(EssLeaveConfirmDto dto);

    String confirmLeave(String applyNo, String flag, String hrComment);

    /** Danh sách xác nhận nộp giấy tờ nghỉ ốm (viewSickLeaveProofConfirmList). */
    DataTablesResponse<EssLeaveConfirmDto> getSickLeaveProofPageList(EssLeaveConfirmDto dto);

    /** Xác nhận đã nộp giấy tờ nghỉ ốm cho các đơn đã chọn - trả về số đơn cập nhật. */
    int confirmSickLeaveProof(List<String> applyNos, String flag);
}
