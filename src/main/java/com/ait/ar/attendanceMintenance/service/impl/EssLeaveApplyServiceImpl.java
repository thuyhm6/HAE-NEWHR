package com.ait.ar.attendanceMintenance.service.impl;

import com.ait.ar.attendanceMintenance.dto.EssLeaveApplyDto;
import com.ait.ar.attendanceMintenance.dto.EssLeaveApplyImportTempDto;
import com.ait.sy.syAffirm.dto.SyAffirmEmailDto;
import com.ait.sy.syAffirm.mapper.SyAffirmEmailMapper;
import com.ait.ar.attendanceMintenance.mapper.EssLeaveApplyMapper;
import com.ait.ar.attendanceMintenance.service.EssLeaveApplyService;
import com.ait.ess.empinfo.dto.EssPersonalInfoDto;
import com.ait.ess.empinfo.mapper.EssPersonalInfoMapper;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ait.exception.BusinessException;

import java.util.Arrays;
import java.util.HashMap;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class EssLeaveApplyServiceImpl implements EssLeaveApplyService {

    private static final Logger log = LoggerFactory.getLogger(EssLeaveApplyServiceImpl.class);

    private static final String APPLY_TYPE_NO = "21";
    //private static final String APPLY_TYPE_NO = "31";
    private static final String APPLY_AFFIRM_FLAG = "14014306";
    /** Trạng thái được phép hủy (giống JSP cũ: chỉ hiện checkbox với 14014306/07/08). */
    private static final List<String> CANCELABLE_FLAGS = Arrays.asList("14014306", "14014307", "14014308");

    @Autowired
    private EssLeaveApplyMapper essLeaveApplymapper;

    @Autowired
    private SyAffirmEmailMapper affirmorMapper;

    @Autowired
    private EssPersonalInfoMapper essPersonalInfoMapper;

    @Override
    public List<EssLeaveApplyDto> getList(EssLeaveApplyDto dto) {
        return essLeaveApplymapper.selectList(dto);
    }

    @Override
    public List<EssLeaveApplyImportTempDto> getImportTempList(String errorOnly) {
        return essLeaveApplymapper.selectImportTempList(toTrimmedString(errorOnly));
    }

    @Override
    @Transactional
    public String importTempToOfficial() {
        Map<String, Object> params = new HashMap<>();
        params.put("message", "");
        essLeaveApplymapper.callImportAttendanceTemp(params);

        String message = toTrimmedString(params.get("message"));
        if (isProcedureErrorMessage(message)) {
            throw new IllegalStateException(message);
        }
        return message;
    }

    @Override
    public Map<String, Object> getLeaveApplyDetail(String applyNo, String applyType) {
        String resolvedApplyNo = toTrimmedString(applyNo);
        if (resolvedApplyNo.isEmpty()) {
            Map<String, Object> empty = new HashMap<>();
            empty.put("leaveInfo", null);
            empty.put("employeeInfo", null);
            empty.put("approvalList", Collections.emptyList());
            return empty;
        }

        EssLeaveApplyDto leaveInfo = essLeaveApplymapper.selectLeaveApplyInfo(resolvedApplyNo);

        String resolvedApplyType = toTrimmedString(applyType);
        if (resolvedApplyType.isEmpty() && leaveInfo != null) {
            resolvedApplyType = toTrimmedString(leaveInfo.getLeaveTypeCode());
        }

        List<SyAffirmEmailDto> approvalList = essLeaveApplymapper.selectApprovalInfo(resolvedApplyNo,
                resolvedApplyType);

        Map<String, Object> result = new HashMap<>();
        result.put("leaveInfo", leaveInfo);
        result.put("employeeInfo", leaveInfo);
        result.put("approvalList", approvalList == null ? Collections.emptyList() : approvalList);
        return result;
    }

    @Override
    @Transactional
    public void saveLeaveApply(Map<String, Object> params) {

        Object applyNoObj = params.get("applyNo");
        boolean isNew = applyNoObj == null || applyNoObj.toString().trim().isEmpty()
                || applyNoObj.toString().equals("0");
        String personId = toTrimmedString(params.get("personId"));
        String applyNo = "";

        if (personId.isEmpty()) {
            throw new IllegalArgumentException("personId is required");
        }
        params.put("personId", personId);
        params.put("applyTypeNo", APPLY_TYPE_NO);

        // Kiểm tra xung đột thời gian trước khi lưu.
        // Bỏ qua record có AFFIRM_FLAG IN ('14014309','14014310') hoặc CONFIRM_FLAG = 0.
        String currentApplyNo = applyNoObj != null ? applyNoObj.toString().trim() : "";
        checkTimeConflict(params, currentApplyNo);
        checkLeaveClash(params, currentApplyNo);

        // 1. Insert/Update thủ tục Leave Apply
        if (isNew) {
            applyNo = essLeaveApplymapper.getNextApplySeq().toString();
            params.put("applyNo", applyNo);
            essLeaveApplymapper.insertLeaveApply(params);
        } else {
            applyNo = applyNoObj.toString();
            essLeaveApplymapper.updateLeaveApply(params);
        }

        String lastName = "";
        if (params.get("leaveFromTime").toString().equals(params.get("leaveToTime").toString())) {
            lastName = "Apply(" + params.get("localName") + ")[Date：" + params.get("leaveFromTime") + "]";
        } else {
            lastName = "Apply(" + params.get("localName") + ")[Date：" + params.get("leaveFromTime") + " ~ "
                    + params.get("leaveToTime") + "]";
        }

        EssPersonalInfoDto empInfo = essPersonalInfoMapper.findMyInfo(personId);
        String applyPersonInfo;
        if (empInfo != null) {
            applyPersonInfo = safeString(empInfo.getLocalName()) + " / "
                    + safeString(empInfo.getPostGradeName()) + " / "
                    + safeString(empInfo.getDeptName());
        } else {
            applyPersonInfo = safeString(params.get("localName")) + " (" + safeString(params.get("empId")) + ")";
        }

        // 2. Cập nhật tiến trình phê duyệt (xóa cũ)
        params.put("message", "");
        essLeaveApplymapper.callDeleteLeaveConfirm(params); // call delete procedure
        essLeaveApplymapper.deleteArApplyResult(applyNo);

        // 3. Insert duyệt mức 0 (Người tạo)
        SyAffirmEmailDto affirmor0 = new SyAffirmEmailDto();
        affirmor0.setAffirmType("4");
        affirmor0.setAffirmLevel("0");
        affirmor0.setAffirmPersonId(personId);
        affirmor0.setApplyType(params.get("leaveTypeCode").toString());
        affirmor0.setApplyTypeCode(APPLY_TYPE_NO);
        affirmor0.setApplyAffirmFlag("14014306");
        affirmor0.setApplyFlag("0");
        affirmor0.setLastName(lastName);
        affirmor0.setApplyPersonInfo(applyPersonInfo);
        affirmor0.setApplyNo(applyNo);

        affirmorMapper.delete(applyNo);
        affirmorMapper.insert(affirmor0);

        // 4. Insert các mức duyệt tiếp theo
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> manualApprovers = (List<Map<String, Object>>) params.get("approvers");

        if (manualApprovers != null && !manualApprovers.isEmpty()) {
            // Dùng danh sách người phê duyệt do người dùng tự thêm
            log.info("saveLeaveApply: using {} manual approvers for applyNo={}", manualApprovers.size(), applyNo);
            int level = 1;
            for (Map<String, Object> approver : manualApprovers) {
                String approverPersonId = toTrimmedString(approver.get("personId"));
                if (approverPersonId.isEmpty()) continue;
                // approvType từ FE: '1' = Phê duyệt, '3' = Thông báo (mặc định '1' nếu không gửi lên)
                String approvType = toTrimmedString(approver.get("approvType"));
                SyAffirmEmailDto affirmor = new SyAffirmEmailDto();
                affirmor.setAffirmType(approvType.isEmpty() ? "1" : approvType);
                affirmor.setApplyNo(applyNo);
                affirmor.setApplyType(params.get("leaveTypeCode").toString());
                affirmor.setApplyTypeCode("21");
                affirmor.setApplyAffirmFlag("14014306");
                affirmor.setApplyFlag("0");
                affirmor.setAffirmPersonId(approverPersonId);
                affirmor.setAffirmLevel(String.valueOf(level++));
                affirmor.setLastName(lastName);
                affirmor.setApplyPersonInfo(applyPersonInfo);
                affirmor.setLocalName(toTrimmedString(approver.get("localName")));
                affirmor.setEmpId(toTrimmedString(approver.get("empId")));
                affirmorMapper.insert(affirmor);
            }
        } else {
            // Fallback: lấy người phê duyệt tự động từ hệ thống (GET_AFFIRMOR_LIST_IMPROVE)
            log.info("saveLeaveApply: no manual approvers, fetching auto approver list for applyNo={}", applyNo);
            Map<String, Object> affirmorParams = new HashMap<>();
            affirmorParams.put("applyTypeNo", params.get("applyTypeNo"));
            affirmorParams.put("personId", personId);
            affirmorParams.put("applyTypeCode", params.get("leaveTypeCode"));
            affirmorParams.put("applyLength", params.get("applyLength"));
            affirmorParams.put("lang", "vi");

            affirmorMapper.getAffirmorList(affirmorParams);

            @SuppressWarnings("unchecked")
            List<SyAffirmEmailDto> affirmorList = (List<SyAffirmEmailDto>) affirmorParams.get("resultList");
            if (affirmorList != null) {
                for (SyAffirmEmailDto affirmor : affirmorList) {
                    affirmor.setAffirmType("1");
                    affirmor.setApplyNo(applyNo);
                    affirmor.setApplyType(params.get("leaveTypeCode").toString());
                    affirmor.setApplyTypeCode("21");
                    affirmor.setApplyAffirmFlag("14014306");
                    affirmor.setApplyFlag("0");
                    affirmor.setAffirmPersonId(affirmor.getAffirmorId());
                    affirmor.setLastName(lastName);
                    affirmor.setApplyPersonInfo(applyPersonInfo);
                    affirmorMapper.insert(affirmor);
                }
            }
        }
    }

    @Override
    public Map<String, Object> calculateLeaveLength(String fromDateTime, String toDateTime, String leaveTypeCode) {
        Map<String, Object> result = essLeaveApplymapper.selectLeaveLength(
                toTrimmedString(fromDateTime),
                toTrimmedString(toDateTime),
                toTrimmedString(leaveTypeCode));
        return result != null ? result : new HashMap<>();
    }

    @Override
    public List<EssLeaveApplyDto> getMyLeaveApplyList(EssLeaveApplyDto dto) {
        return essLeaveApplymapper.selectMyLeaveApplyList(dto);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int cancelMyLeaveApplyList(List<String> applyNos, String personId) throws BusinessException {
        if (applyNos == null || applyNos.isEmpty()) {
            throw new BusinessException("alert.message.ess.affirmApply.chooseApplyRecordFirstForBatch", "No apply selected");
        }
        log.info("cancelMyLeaveApplyList personId={} applyNos={}", personId, applyNos);
        try {
            // Kiểm tra toàn bộ trước khi hủy (bản cũ kiểm tra ở JSP: chỉ 14014306/07/08 có checkbox, AR_FLAG -1/-2 = khóa)
            for (String raw : applyNos) {
                String applyNo = toTrimmedString(raw);
                Map<String, Object> check = essLeaveApplymapper.selectMyLeaveCancelCheck(applyNo);
                if (check == null || !toTrimmedString(check.get("PERSON_ID")).equals(toTrimmedString(personId))
                        || !CANCELABLE_FLAGS.contains(toTrimmedString(check.get("AFFIRM_FLAG")))) {
                    throw new BusinessException("alert.message.ess.affirmApply.chooseApplyRecordFirstForBatch",
                            "Apply not cancelable: " + applyNo);
                }
                String arFlag = toTrimmedString(check.get("AR_FLAG"));
                if ("-1".equals(arFlag) || "-2".equals(arFlag)) {
                    throw new BusinessException("ar.viewApplyAttenanceManagentInfoList.BAOHANKAOQINGUANBIDESHIJIAN.b",
                            "Attendance locked: " + applyNo);
                }
            }
            int count = 0;
            for (String raw : applyNos) {
                String applyNo = toTrimmedString(raw);
                // 1. PKG_AFFIRM_EMAIL.PR_DELETE_LEAVE_CONFIRM
                Map<String, Object> deleteParams = new HashMap<>();
                deleteParams.put("applyNo", applyNo);
                deleteParams.put("message", "");
                essLeaveApplymapper.callDeleteLeaveConfirm(deleteParams);
                String deleteMsg = toTrimmedString(deleteParams.get("message"));
                if (isProcedureErrorMessage(deleteMsg)) {
                    throw new IllegalStateException(deleteMsg);
                }
                // 2. AR_SHIFT_CHANGE (tính lại công) - phải chạy khi đơn còn ACTIVITY = 1
                essLeaveApplymapper.insertArShiftChangeForLeave(applyNo);
                // 3. AFFIRM_FLAG = 14014310 (updateEssLeaveApplyTable)
                Map<String, Object> updateParams = new HashMap<>();
                updateParams.put("applyNo", applyNo);
                essLeaveApplymapper.updateCancelLeaveApply(updateParams);
                // 4. PKG_AFFIRM_EMAIL.PR_AFFIRM_CANCEL
                Map<String, Object> affirmInfo = essLeaveApplymapper.selectAffirmEmailForCancel(applyNo);
                if (affirmInfo != null) {
                    Map<String, Object> cancelParams = new HashMap<>();
                    cancelParams.put("applyNo", toTrimmedString(affirmInfo.get("APPLY_NO")));
                    cancelParams.put("applyType", toTrimmedString(affirmInfo.get("APPLY_TYPE")));
                    cancelParams.put("applyFlag", toTrimmedString(affirmInfo.get("APPLY_FLAG")));
                    cancelParams.put("message", "");
                    essLeaveApplymapper.callAffirmCancel(cancelParams);
                    String cancelMsg = toTrimmedString(cancelParams.get("message"));
                    if (isProcedureErrorMessage(cancelMsg)) {
                        throw new IllegalStateException(cancelMsg);
                    }
                }
                count++;
            }
            return count;
        } catch (BusinessException e) {
            log.warn("cancelMyLeaveApplyList bị từ chối: {}", e.getMessage());
            throw e;
        } catch (RuntimeException e) {
            log.error("cancelMyLeaveApplyList lỗi applyNos={}", applyNos, e);
            throw e;
        }
    }

    @Override
    public Map<String, Object> getMyVacationInfo(String personId) {
        if (personId == null || personId.trim().isEmpty()) {
            return new HashMap<>();
        }
        Map<String, Object> result = essLeaveApplymapper.selectMyVacationInfo(personId.trim());
        return result != null ? result : new HashMap<>();
    }

    @Override
    public Map<String, Object> calcLeaveLengthForPerson(String personId, String fromTime, String toTime, String leaveTypeCode) {
        log.info("calcLeaveLengthForPerson personId={} from={} to={} type={}", personId, fromTime, toTime, leaveTypeCode);
        try {
            Map<String, Object> result = essLeaveApplymapper.selectLeaveLengthForPerson(
                    toTrimmedString(personId),
                    toTrimmedString(fromTime),
                    toTrimmedString(toTime),
                    toTrimmedString(leaveTypeCode));
            return result != null ? result : new HashMap<>();
        } catch (Exception e) {
            log.error("calcLeaveLengthForPerson error personId={}", personId, e);
            return new HashMap<>();
        }
    }

    @Override
    public Map<String, Object> getEmpDefaultInfo(String personId) {
        log.info("getEmpDefaultInfo personId={}", personId);
        try {
            Map<String, Object> result = essLeaveApplymapper.selectEmpDefaultInfo(toTrimmedString(personId));
            return result != null ? result : new HashMap<>();
        } catch (Exception e) {
            log.error("getEmpDefaultInfo error personId={}", personId, e);
            return new HashMap<>();
        }
    }

    @Override
    @Transactional
    public void cancelLeaveApplyByApplyNo(String applyNo) {
        String trimmedApplyNo = toTrimmedString(applyNo);
        if (trimmedApplyNo.isEmpty()) {
            throw new IllegalArgumentException("applyNo is required");
        }
        log.info("cancelLeaveApplyByApplyNo applyNo={}", trimmedApplyNo);

        // 1. Cập nhật ACTIVITY=1, AFFIRM_FLAG=14014310
        Map<String, Object> updateParams = new HashMap<>();
        updateParams.put("applyNo", trimmedApplyNo);
        essLeaveApplymapper.updateCancelLeaveApply(updateParams);

        // 2. Gọi PKG_AFFIRM_EMAIL.PR_DELETE_LEAVE_CONFIRM
        Map<String, Object> deleteParams = new HashMap<>();
        deleteParams.put("applyNo", trimmedApplyNo);
        deleteParams.put("message", "");
        essLeaveApplymapper.callDeleteLeaveConfirm(deleteParams);
        String deleteMsg = toTrimmedString(deleteParams.get("message"));
        if (isProcedureErrorMessage(deleteMsg)) {
            throw new IllegalStateException(deleteMsg);
        }

        // 3. Lấy APPLY_NO, APPLY_TYPE, APPLY_FLAG từ SY_AFFIRM_EMAIL
        Map<String, Object> affirmInfo = essLeaveApplymapper.selectAffirmEmailForCancel(trimmedApplyNo);

        // 4. Gọi PKG_AFFIRM_EMAIL.PR_AFFIRM_CANCEL
        if (affirmInfo != null) {
            Map<String, Object> cancelParams = new HashMap<>();
            cancelParams.put("applyNo", toTrimmedString(affirmInfo.get("APPLY_NO")));
            cancelParams.put("applyType", toTrimmedString(affirmInfo.get("APPLY_TYPE")));
            cancelParams.put("applyFlag", toTrimmedString(affirmInfo.get("APPLY_FLAG")));
            cancelParams.put("message", "");
            essLeaveApplymapper.callAffirmCancel(cancelParams);
            String cancelMsg = toTrimmedString(cancelParams.get("message"));
            if (isProcedureErrorMessage(cancelMsg)) {
                throw new IllegalStateException(cancelMsg);
            }
        } else {
            log.warn("cancelLeaveApplyByApplyNo: no affirm email record found for applyNo={}", trimmedApplyNo);
        }
    }

    /**
     * Port InfoApplyLeaveDaoImpl#delAttendanceApplyInfoForBatch dự án cũ, với mỗi đơn:
     * PR_DELETE_LEAVE_CONFIRM -> ghi AR_SHIFT_CHANGE -> ACTIVITY = 0 -> xóa AR_APPLY_RESULT -> PR_AFFIRM_CANCEL.
     */
    @Override
    @Transactional(rollbackFor = Exception.class)
    public void deleteLeaveApplyBatch(List<String> applyNos) {
        if (applyNos == null || applyNos.isEmpty()) {
            throw new IllegalArgumentException("applyNos is required");
        }
        for (String raw : applyNos) {
            String applyNo = toTrimmedString(raw);
            if (applyNo.isEmpty()) {
                continue;
            }
            try {
                log.info("deleteLeaveApplyBatch applyNo={}", applyNo);
                Map<String, Object> deleteParams = new HashMap<>();
                deleteParams.put("applyNo", applyNo);
                deleteParams.put("message", "");
                essLeaveApplymapper.callDeleteLeaveConfirm(deleteParams);
                String deleteMsg = toTrimmedString(deleteParams.get("message"));
                if (isProcedureErrorMessage(deleteMsg)) {
                    throw new IllegalStateException(deleteMsg);
                }

                essLeaveApplymapper.insertArShiftChangeForLeave(applyNo);
                essLeaveApplymapper.softDeleteLeaveApply(applyNo);
                essLeaveApplymapper.deleteArApplyResult(applyNo);

                Map<String, Object> affirmInfo = essLeaveApplymapper.selectAffirmEmailForCancel(applyNo);
                if (affirmInfo != null) {
                    Map<String, Object> cancelParams = new HashMap<>();
                    cancelParams.put("applyNo", toTrimmedString(affirmInfo.get("APPLY_NO")));
                    cancelParams.put("applyType", toTrimmedString(affirmInfo.get("APPLY_TYPE")));
                    cancelParams.put("applyFlag", toTrimmedString(affirmInfo.get("APPLY_FLAG")));
                    cancelParams.put("message", "");
                    essLeaveApplymapper.callAffirmCancel(cancelParams);
                    String cancelMsg = toTrimmedString(cancelParams.get("message"));
                    if (isProcedureErrorMessage(cancelMsg)) {
                        throw new IllegalStateException(cancelMsg);
                    }
                }
            } catch (RuntimeException e) {
                log.error("deleteLeaveApplyBatch lỗi tại applyNo={}", applyNo, e);
                throw e;
            }
        }
    }

    @Override
    @Transactional
    public void resubmitLeaveApply(Map<String, Object> params) {
        String oldApplyNo = toTrimmedString(params.get("applyNo"));
        if (oldApplyNo.isEmpty()) {
            throw new IllegalArgumentException("applyNo là bắt buộc để tạo lại đơn");
        }
        log.info("resubmitLeaveApply oldApplyNo={}", oldApplyNo);

        // 1. Xóa đơn cũ khỏi ESS_LEAVE_APPLY_TB
        essLeaveApplymapper.deleteLeaveApplyByApplyNo(oldApplyNo);

        // 2. Xóa SY_AFFIRM_EMAIL liên quan đến đơn cũ
        affirmorMapper.delete(oldApplyNo);

        // 3. Xóa AR_APPLY_RESULT liên quan đến đơn cũ
        essLeaveApplymapper.deleteArApplyResult(oldApplyNo);

        // 4. Tạo mới đơn với thông tin đã chỉnh sửa
        params.put("applyNo", "");
        saveLeaveApply(params);
    }

    private void checkLeaveClash(Map<String, Object> params, String currentApplyNo) {
        String personId = toTrimmedString(params.get("personId"));
        String fromTime = toTrimmedString(params.get("leaveFromTime"));
        String toTime   = toTrimmedString(params.get("leaveToTime"));
        log.info("checkLeaveClash personId={} from={} to={}", personId, fromTime, toTime);
        try {
            // Truyền APPLY_NO để AR_GET_LEAVE_CLASH bỏ qua chính đơn đang cập nhật (đơn mới = rỗng)
            Integer result = essLeaveApplymapper.selectLeaveClash(currentApplyNo, personId, fromTime, toTime);
            if (result == null) return;
            if (result > 0) {
                throw new IllegalStateException("Trùng với chấm công trước đó, xin kiểm tra thời gian này đã xin phép hay chưa!");
            } else if (result == -1) {
                throw new IllegalStateException("Ngày công đã chốt, xin kiểm tra lại!");
            } else if (result == -2) {
                throw new IllegalStateException("Thời gian đã khóa, xin kiểm tra lại!");
            }
        } catch (IllegalStateException e) {
            throw e;
        } catch (Exception e) {
            log.error("checkLeaveClash error personId={}", personId, e);
            throw new IllegalStateException("Lỗi kiểm tra xung đột chấm công: " + e.getMessage());
        }
    }

    private void checkTimeConflict(Map<String, Object> params, String currentApplyNo) {
        Map<String, Object> conflictParams = new HashMap<>();
        conflictParams.put("personId", params.get("personId"));
        conflictParams.put("leaveFromTime", params.get("leaveFromTime"));
        conflictParams.put("leaveToTime", params.get("leaveToTime"));
        conflictParams.put("applyNo", currentApplyNo != null ? currentApplyNo : "");
        int conflictCount = essLeaveApplymapper.countConflictLeaveApply(conflictParams);
        if (conflictCount > 0) {
            throw new IllegalStateException("Thời gian nghỉ phép bị xung đột với đơn đã tồn tại.");
        }
    }

    private String toTrimmedString(Object value) {
        return value == null ? "" : value.toString().trim();
    }

    private boolean isProcedureErrorMessage(String message) {
        if (message == null || message.trim().isEmpty()) {
            return false;
        }
        String normalized = message.toLowerCase(Locale.ROOT);
        return normalized.contains("ora-")
                || normalized.contains("error")
                || normalized.contains("loi");
    }

    private String safeString(Object value) {
        return value == null ? "" : value.toString().trim();
    }
}
