package com.ait.ar.attendanceSettings.service.impl;

import com.ait.ar.attendanceSettings.dto.ArVacEmpDto;
import com.ait.ar.attendanceSettings.mapper.ArVacEmpMapper;
import com.ait.ar.attendanceSettings.service.ArVacEmpService;
import com.ait.exception.BusinessException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Quản lý sử dụng phép năm - port từ CompanyCalendarSerImp (viewVacEmpList / saveEmpVacInfo / executeVacClear) dự án cũ.
 */
@Service
public class ArVacEmpServiceImpl implements ArVacEmpService {

    private static final Logger log = LoggerFactory.getLogger(ArVacEmpServiceImpl.class);

    @Autowired
    private ArVacEmpMapper arVacEmpMapper;

    @Override
    @Transactional(readOnly = true)
    public List<ArVacEmpDto> getVacEmpList(ArVacEmpDto params) {
        ArVacEmpDto safeParams = params == null ? new ArVacEmpDto() : params;
        if (safeParams.getVacId() == null || safeParams.getVacId().trim().isEmpty()) {
            safeParams.setVacId(String.valueOf(LocalDate.now().getYear()));
        }
        try {
            return arVacEmpMapper.selectVacEmpList(safeParams);
        } catch (Exception e) {
            log.error("[ArVacEmpService] getVacEmpList error, vacId={}", safeParams.getVacId(), e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void saveVacInfo(List<Map<String, Object>> items) throws BusinessException {
        if (items == null || items.isEmpty()) {
            throw new BusinessException("ess.message.NO_NEED_TO_SAVE_DATA", "Không có dữ liệu cần lưu.");
        }
        try {
            for (Map<String, Object> item : items) {
                String vacationNo = str(item.get("vacationNo"));
                if (vacationNo.isEmpty()) {
                    continue;
                }
                String addVac = str(item.get("addVac"));
                // Phép đặc biệt phải là số (cho phép số thập phân / âm như bản cũ)
                if (!addVac.isEmpty()) {
                    try {
                        new BigDecimal(addVac);
                    } catch (NumberFormatException ex) {
                        throw new BusinessException("ar.viewVacEmpList.msg.addVacInvalid", "Phép đặc biệt phải là số.");
                    }
                }
                Map<String, Object> param = new HashMap<>();
                param.put("vacationNo", vacationNo);
                param.put("addVac", addVac.isEmpty() ? "0" : addVac);
                param.put("remark", str(item.get("remark")));
                arVacEmpMapper.updateVacEmpInfo(param);
            }
            log.info("[ArVacEmpService] saveVacInfo: {} dòng", items.size());
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            log.error("[ArVacEmpService] saveVacInfo error", e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void executeVacClear(String clearYear, String payScheduleNo) throws BusinessException {
        if (payScheduleNo == null || payScheduleNo.trim().isEmpty()) {
            throw new BusinessException("ar.viewVacClearInfo.QINGXUANZEZHIFUJIHUA.b", "Vui lòng chọn kế hoạch trả lương!");
        }
        try {
            Map<String, Object> param = new HashMap<>();
            param.put("clearYear", clearYear);
            param.put("payScheduleNo", payScheduleNo.trim());
            int inserted = arVacEmpMapper.insertVacClearIntoPaParamData(param);
            int updated = arVacEmpMapper.updateVacEmpAfterClear(param);
            log.info("[ArVacEmpService] executeVacClear year={}, paySchedule={}, inserted={}, updated={}",
                    clearYear, payScheduleNo, inserted, updated);
        } catch (Exception e) {
            log.error("[ArVacEmpService] executeVacClear error, year={}, paySchedule={}", clearYear, payScheduleNo, e);
            throw e;
        }
    }

    private static String str(Object o) {
        return o == null ? "" : o.toString().trim();
    }
}
