package com.ait.ess.infoApply.service.impl;

import com.ait.ar.attendanceMintenance.service.ArOvertimeManagentService;
import com.ait.ess.infoApply.dto.EssOtApplyListDto;
import com.ait.exception.BusinessException;
import com.ait.ess.infoApply.mapper.EssOtApplyMapper;
import com.ait.ess.infoApply.service.EssOtApplyService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class EssOtApplyServiceImpl implements EssOtApplyService {

    private static final Logger log = LoggerFactory.getLogger(EssOtApplyServiceImpl.class);

    /** Trạng thái được phép hủy: chờ duyệt / đang duyệt / đã duyệt (JSP cũ) */
    private static final List<String> CANCELABLE_FLAGS = Arrays.asList("14014306", "14014307", "14014308");
    private static final String KEY_CHOOSE_FIRST = "alert.message.ess.affirmApply.chooseApplyRecordFirstForBatch";
    private static final String KEY_CANCEL_FAIL = "alert.message.JIABANQUXIAOSHIBAI.b";
    private static final String KEY_LOCKED = "ar.viewApplyAttenanceManagentInfoList.BAOHANKAOQINGUANBIDESHIJIAN.b";

    @Autowired
    private EssOtApplyMapper mapper;

    @Autowired
    private ArOvertimeManagentService overtimeManagentService;

    @Override
    public Map<String, Object> getOtDateInfo(String applyDate) {
        if (applyDate == null || applyDate.trim().isEmpty()) {
            return new HashMap<>();
        }
        try {
            Map<String, Object> result = mapper.selectOtDateInfo(applyDate.trim());
            return result != null ? result : new HashMap<>();
        } catch (Exception e) {
            log.error("Failed to get OT date info for applyDate={}", applyDate, e);
            return new HashMap<>();
        }
    }

    @Override
    public Map<String, Object> getOtDuration(String applyOtDate, String otFromTime, String otToTime, String deductYn) {
        try {
            Map<String, Object> result = mapper.selectOtDuration(applyOtDate, otFromTime, otToTime, deductYn);
            return result != null ? result : new HashMap<>();
        } catch (Exception e) {
            log.error("Failed to get OT duration for applyOtDate={}", applyOtDate, e);
            return new HashMap<>();
        }
    }

    @Override
    public List<EssOtApplyListDto> getMyOtApplyList(EssOtApplyListDto dto) {
        List<EssOtApplyListDto> result = mapper.selectMyOtApplyList(dto);
        return result != null ? result : Collections.emptyList();
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int cancelMyOtApplyList(List<String> applyNos, String personId) throws BusinessException {
        return cancelOwnOt(applyNos, personId, false);
    }

    @Override
    public List<EssOtApplyListDto> getMyOtApplyOverList(EssOtApplyListDto dto) {
        List<EssOtApplyListDto> result = mapper.selectMyOtApplyOverList(dto);
        return result != null ? result : Collections.emptyList();
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int cancelMyOtApplyOverList(List<String> applyNos, String personId) throws BusinessException {
        return cancelOwnOt(applyNos, personId, true);
    }

    /**
     * Port delOvertimeApplyInBatch2 / delOtoverApply (InfoApplySerImpl dự án cũ):
     * chỉ hủy đơn của chính NV, trạng thái 14014306/14014307/14014308, chưa khóa (AR_FLAG khác -1/-2);
     * mỗi đơn: AFFIRM_FLAG = 14014310 + PR_DELETE_OT_CONFIRM + PR_AFFIRM_CANCEL (ArOvertimeManagentService).
     */
    private int cancelOwnOt(List<String> applyNos, String personId, boolean over) throws BusinessException {
        log.info("cancelOwnOt over={} personId={} applyNos={}", over, personId, applyNos);
        if (applyNos == null || applyNos.isEmpty()) {
            throw new BusinessException(KEY_CHOOSE_FIRST, KEY_CHOOSE_FIRST);
        }
        try {
            for (String raw : applyNos) {
                String applyNo = raw == null ? "" : raw.trim();
                if (applyNo.isEmpty()) continue;
                Map<String, Object> info = mapper.selectCancelCheck(applyNo, over);
                if (info == null || personId == null || !personId.equals(str(info.get("PERSON_ID")))
                        || !CANCELABLE_FLAGS.contains(str(info.get("AFFIRM_FLAG")))) {
                    throw new BusinessException(KEY_CANCEL_FAIL, KEY_CANCEL_FAIL);
                }
                String arFlag = str(info.get("AR_FLAG"));
                if ("-1".equals(arFlag) || "-2".equals(arFlag)) {
                    throw new BusinessException(KEY_LOCKED, KEY_LOCKED);
                }
            }
            int count = 0;
            for (String raw : applyNos) {
                String applyNo = raw == null ? "" : raw.trim();
                if (applyNo.isEmpty()) continue;
                if (over) {
                    overtimeManagentService.cancelOvertimeApplyOver(applyNo);
                } else {
                    overtimeManagentService.cancelOvertimeApply(applyNo);
                }
                count++;
            }
            return count;
        } catch (BusinessException e) {
            log.warn("cancelOwnOt business error: {}", e.getErrorCode());
            throw e;
        } catch (Exception e) {
            log.error("cancelOwnOt error over={} applyNos={}", over, applyNos, e);
            throw e;
        }
    }

    private static String str(Object v) {
        return v == null ? "" : v.toString().trim();
    }

    @Override
    public Map<String, Object> getHrDeptManager() {
        try {
            Map<String, Object> result = mapper.selectHrDeptManager();
            return result != null ? result : new HashMap<>();
        } catch (Exception e) {
            log.error("Failed to get HR department manager info", e);
            return new HashMap<>();
        }
    }
}
