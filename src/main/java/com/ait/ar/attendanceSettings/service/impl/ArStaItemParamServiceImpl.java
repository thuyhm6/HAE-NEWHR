package com.ait.ar.attendanceSettings.service.impl;

import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ait.ar.attendanceSettings.dto.ArStaItemDto;
import com.ait.ar.attendanceSettings.dto.ArStaItemParamDto;
import com.ait.ar.attendanceSettings.dto.ArStaItemParamSaveRequest;
import com.ait.ar.attendanceSettings.mapper.ArStaItemParamMapper;
import com.ait.ar.attendanceSettings.service.ArStaItemParamService;

/** Port từ SummaryItemSerImp (getSummaryParamItemList1/add/update/delete/updateSummaryParamItemInfoCalOrder) dự án cũ. */
@Service
public class ArStaItemParamServiceImpl implements ArStaItemParamService {

    private static final Logger log = LoggerFactory.getLogger(ArStaItemParamServiceImpl.class);

    @Autowired
    private ArStaItemParamMapper mapper;

    @Override
    @Transactional(readOnly = true)
    public List<ArStaItemParamDto> getParamList(String itemName) {
        try {
            return mapper.selectParamList(itemName == null ? null : itemName.trim());
        } catch (Exception e) {
            log.error("Failed to load summary param list itemName={}", itemName, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public ArStaItemParamDto getParam(String paramNo) {
        try {
            return mapper.selectParamByNo(paramNo);
        } catch (Exception e) {
            log.error("Failed to load summary param paramNo={}", paramNo, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<ArStaItemDto> getAvailableItems() {
        try {
            return mapper.selectAvailableItems();
        } catch (Exception e) {
            log.error("Failed to load available summary items", e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public boolean saveParam(ArStaItemParamSaveRequest request) {
        String paramNo = request.getParamNo() == null || request.getParamNo().trim().isEmpty()
                ? null : request.getParamNo().trim();
        request.setParamNo(paramNo);
        log.info("Save summary param paramNo={} itemNo={}", paramNo, request.getItemNo());
        try {
            if (mapper.countDuplicate(request.getItemNo(), paramNo) > 0) {
                return false;
            }
            if (paramNo == null) {
                mapper.insertParam(request);
            } else {
                mapper.updateParam(request);
            }
            return true;
        } catch (Exception e) {
            log.error("Failed to save summary param paramNo={}", paramNo, e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public boolean deleteParam(String paramNo) {
        log.info("Delete summary param paramNo={}", paramNo);
        try {
            if (mapper.countSummaryColumn(paramNo) > 0) {
                return false;
            }
            mapper.deactivateParam(paramNo);
            return true;
        } catch (Exception e) {
            log.error("Failed to delete summary param paramNo={}", paramNo, e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public boolean swapOrder(String paramNo, String otherParamNo) {
        log.info("Swap summary param order {} <-> {}", paramNo, otherParamNo);
        try {
            ArStaItemParamDto a = mapper.selectParamByNo(paramNo);
            ArStaItemParamDto b = mapper.selectParamByNo(otherParamNo);
            if (a == null || b == null) {
                return false;
            }
            mapper.updateCalOrder(a.getParamNo(), b.getCalOrder());
            mapper.updateCalOrder(b.getParamNo(), a.getCalOrder());
            return true;
        } catch (Exception e) {
            log.error("Failed to swap summary param order {} <-> {}", paramNo, otherParamNo, e);
            throw e;
        }
    }
}
