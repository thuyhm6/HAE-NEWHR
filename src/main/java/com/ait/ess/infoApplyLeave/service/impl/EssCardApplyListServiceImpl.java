package com.ait.ess.infoApplyLeave.service.impl;

import com.ait.exception.BusinessException;
import com.ait.ess.infoApplyLeave.dto.EssCardApplyListDto;
import com.ait.ess.infoApplyLeave.mapper.EssCardApplyListMapper;
import com.ait.ess.infoApplyLeave.service.EssCardApplyListService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.temporal.TemporalAdjusters;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;
import java.util.List;

@Service
public class EssCardApplyListServiceImpl implements EssCardApplyListService {

    private static final Logger log = LoggerFactory.getLogger(EssCardApplyListServiceImpl.class);
    private static final DateTimeFormatter DD_MM_YYYY = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    @Autowired
    private EssCardApplyListMapper mapper;

    @Override
    @Transactional(readOnly = true)
    public List<EssCardApplyListDto> getMyList(EssCardApplyListDto dto) {
        try {
            EssCardApplyListDto params = dto != null ? dto : new EssCardApplyListDto();
            if (isEmpty(params.getStartDate()) || isEmpty(params.getEndDate())) {
                LocalDate today = LocalDate.now();
                if (isEmpty(params.getStartDate())) {
                    params.setStartDate(today.with(TemporalAdjusters.firstDayOfMonth()).format(DD_MM_YYYY));
                }
                if (isEmpty(params.getEndDate())) {
                    params.setEndDate(today.with(TemporalAdjusters.lastDayOfMonth()).format(DD_MM_YYYY));
                }
            }
            List<EssCardApplyListDto> result = mapper.selectMyCardApplyList(params);
            return result != null ? result : Collections.emptyList();
        } catch (Exception e) {
            log.error("Failed to get card apply list", e);
            return Collections.emptyList();
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int cancelMyList(List<String> applyNos) throws BusinessException {
        if (applyNos == null || applyNos.isEmpty()) {
            throw new BusinessException("alert.message.ess.affirmApply.chooseApplyRecordFirstForBatch", "No apply selected");
        }
        log.info("cancelMyList applyNos={}", applyNos);
        try {
            if (mapper.countCancelableMyCardApply(applyNos) != applyNos.size()) {
                throw new BusinessException("alert.message.ess.affirmApply.chooseApplyRecordFirstForBatch", "Apply not cancelable");
            }
            if (mapper.countLockedByArDetail(applyNos) > 0 || mapper.countLockedByDeptManage(applyNos) > 0) {
                throw new BusinessException("ar.viewApplyAttenanceManagentInfoList.BAOHANKAOQINGUANBIDESHIJIAN.b", "Attendance locked");
            }
            int count = 0;
            for (String raw : applyNos) {
                String applyNo = raw == null ? "" : raw.trim();
                // 1. PKG_AFFIRM_EMAIL.PR_DELETE_ATTENDANCEEX_CONFIRM
                Map<String, Object> params = new HashMap<>();
                params.put("applyNo", applyNo);
                params.put("message", "");
                mapper.callDeleteAttendanceExConfirm(params);
                log.debug("PR_DELETE_ATTENDANCEEX_CONFIRM applyNo={} message={}", applyNo, params.get("message"));
                // 2. ESS_CARD_APPLY_TB -> AFFIRM_FLAG = 14014310
                mapper.updateCancelCardApply(applyNo);
                // 3. Xóa chuỗi phê duyệt SY_AFFIRM_EMAIL
                mapper.deleteSyAffirmEmailByApplyNo(applyNo);
                // 4. AR_DETAIL_HAE.ACTIVITY = 1 theo PK_NO
                mapper.updateArDetailActivityByPkNo(applyNo);
                count++;
            }
            return count;
        } catch (BusinessException e) {
            log.warn("cancelMyList bị từ chối: {}", e.getMessage());
            throw e;
        } catch (RuntimeException e) {
            log.error("cancelMyList lỗi applyNos={}", applyNos, e);
            throw e;
        }
    }

    private boolean isEmpty(String s) {
        return s == null || s.trim().isEmpty();
    }
}
