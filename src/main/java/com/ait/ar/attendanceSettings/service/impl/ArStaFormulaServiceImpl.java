package com.ait.ar.attendanceSettings.service.impl;

import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ait.ar.attendanceSettings.dto.ArFormulaCodeDto;
import com.ait.ar.attendanceSettings.dto.ArStaFormulaDto;
import com.ait.ar.attendanceSettings.dto.ArStaFormulaSaveRequest;
import com.ait.ar.attendanceSettings.dto.ArStaItemDto;
import com.ait.ar.attendanceSettings.mapper.ArStaFormulaMapper;
import com.ait.ar.attendanceSettings.service.ArStaFormulaService;

/** Port từ SummaryFormulaSerImp (dự án cũ). Việc đổi mã công thức sang tên hiển thị làm ở frontend. */
@Service
public class ArStaFormulaServiceImpl implements ArStaFormulaService {

    private static final Logger log = LoggerFactory.getLogger(ArStaFormulaServiceImpl.class);

    @Autowired
    private ArStaFormulaMapper mapper;

    @Override
    @Transactional(readOnly = true)
    public List<ArStaItemDto> getFormulaItems() {
        try {
            return mapper.selectFormulaItems();
        } catch (Exception e) {
            log.error("Failed to load summary formula items", e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<ArStaFormulaDto> getFormulaList(String itemNo) {
        try {
            return mapper.selectFormulaList(itemNo);
        } catch (Exception e) {
            log.error("Failed to load summary formulas itemNo={}", itemNo, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public ArStaFormulaDto getFormula(String formularNo) {
        try {
            return mapper.selectFormulaByNo(formularNo);
        } catch (Exception e) {
            log.error("Failed to load summary formula formularNo={}", formularNo, e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public boolean saveFormula(ArStaFormulaSaveRequest request) {
        String formularNo = request.getFormularNo() == null || request.getFormularNo().trim().isEmpty()
                ? null : request.getFormularNo().trim();
        request.setFormularNo(formularNo);
        log.info("Save summary formula formularNo={} itemNo={}", formularNo, request.getItemNo());
        try {
            int rows = formularNo == null ? mapper.insertFormula(request) : mapper.updateFormula(request);
            return rows > 0;
        } catch (Exception e) {
            log.error("Failed to save summary formula formularNo={}", formularNo, e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public boolean deleteFormula(String formularNo) {
        log.info("Delete summary formula formularNo={}", formularNo);
        try {
            return mapper.deleteFormula(formularNo) > 0;
        } catch (Exception e) {
            log.error("Failed to delete summary formula formularNo={}", formularNo, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<ArFormulaCodeDto> getAttItems() {
        try {
            return mapper.selectAttItems();
        } catch (Exception e) {
            log.error("Failed to load formula attendance items", e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<ArFormulaCodeDto> getBasicInfos() {
        try {
            return mapper.selectBasicInfos();
        } catch (Exception e) {
            log.error("Failed to load formula basic infos", e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<ArFormulaCodeDto> getCodeNames() {
        try {
            return mapper.selectCodeNames();
        } catch (Exception e) {
            log.error("Failed to load formula code names", e);
            throw e;
        }
    }
}
