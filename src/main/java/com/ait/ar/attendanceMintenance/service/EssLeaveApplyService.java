package com.ait.ar.attendanceMintenance.service;

import com.ait.ar.attendanceMintenance.dto.EssLeaveApplyDto;
import com.ait.ar.attendanceMintenance.dto.EssLeaveApplyImportTempDto;
import java.util.List;
import java.util.Map;


public interface EssLeaveApplyService {
    List<EssLeaveApplyDto> getList(EssLeaveApplyDto dto);
    void saveLeaveApply(Map<String, Object> params);
    Map<String, Object> getLeaveApplyDetail(String applyNo, String applyType);
    List<EssLeaveApplyImportTempDto> getImportTempList(String errorOnly);
    String importTempToOfficial();
    Map<String, Object> getMyVacationInfo(String personId);
    Map<String, Object> calculateLeaveLength(String fromDateTime, String toDateTime, String leaveTypeCode);
    List<EssLeaveApplyDto> getMyLeaveApplyList(EssLeaveApplyDto dto);
    /** Hủy đơn nghỉ của chính NV (port InfoApplyLeaveDaoImpl#delLeaveApplyInBatch dự án cũ). */
    int cancelMyLeaveApplyList(List<String> applyNos, String personId) throws com.ait.exception.BusinessException;

    Map<String, Object> getEmpDefaultInfo(String personId);

    Map<String, Object> calcLeaveLengthForPerson(String personId, String fromTime, String toTime, String leaveTypeCode);

    void cancelLeaveApplyByApplyNo(String applyNo);

    /** Xóa (mềm) nhiều đơn nghỉ - port delAttendanceApplyInfoForBatch dự án cũ. */
    void deleteLeaveApplyBatch(java.util.List<String> applyNos);

    void resubmitLeaveApply(Map<String, Object> params);
}
