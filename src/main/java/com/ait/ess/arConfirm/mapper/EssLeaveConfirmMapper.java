package com.ait.ess.arConfirm.mapper;

import com.ait.ess.arConfirm.dto.EssLeaveConfirmDto;
import org.apache.ibatis.annotations.Mapper;

import java.util.List;
import java.util.Map;

@Mapper
public interface EssLeaveConfirmMapper {

    int countList(EssLeaveConfirmDto dto);

    List<EssLeaveConfirmDto> selectListPage(EssLeaveConfirmDto dto);

    void callLeaveConfirm(Map<String, Object> params);

    /** Đếm danh sách xác nhận nộp giấy tờ nghỉ ốm (viewSickLeaveProofConfirmList). */
    int countSickLeaveProofList(EssLeaveConfirmDto dto);

    /** Danh sách xác nhận nộp giấy tờ nghỉ ốm - phân trang. */
    List<EssLeaveConfirmDto> selectSickLeaveProofListPage(EssLeaveConfirmDto dto);

    /** Cập nhật PROOF_YN cho 1 đơn (params: applyNo, flag). */
    int updateSickLeaveProof(Map<String, Object> params);
}
