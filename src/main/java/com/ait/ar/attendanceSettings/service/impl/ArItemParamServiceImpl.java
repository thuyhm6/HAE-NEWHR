package com.ait.ar.attendanceSettings.service.impl;

import com.ait.ar.attendanceSettings.dto.ArApplyTypeDto;
import com.ait.ar.attendanceSettings.dto.ArItemParamDto;
import com.ait.ar.attendanceSettings.dto.ArItemParamSaveRequest;
import com.ait.ar.attendanceSettings.mapper.ArItemParamMapper;
import com.ait.ar.attendanceSettings.service.ArItemParamService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ArItemParamServiceImpl implements ArItemParamService {

    private static final Logger log = LoggerFactory.getLogger(ArItemParamServiceImpl.class);

    @Autowired
    private ArItemParamMapper mapper;

    @Override
    @Transactional(readOnly = true)
    public List<ArItemParamDto> getParamList(String itemName) {
        try {
            return mapper.selectParamList(itemName == null ? null : itemName.trim());
        } catch (Exception e) {
            log.error("Failed to load item param list itemName={}", itemName, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<ArItemParamDto> getParamListByItem(String itemNo) {
        try {
            return mapper.selectParamListByItem(itemNo);
        } catch (Exception e) {
            log.error("Failed to load item param list itemNo={}", itemNo, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public ArItemParamDto getParam(String arParamNo) {
        try {
            return mapper.selectParamByNo(arParamNo);
        } catch (Exception e) {
            log.error("Failed to load item param arParamNo={}", arParamNo, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<ArApplyTypeDto> getApplyTypes() {
        try {
            return mapper.selectApplyTypes();
        } catch (Exception e) {
            log.error("Failed to load apply types", e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public boolean saveParam(ArItemParamSaveRequest request) {
        String arParamNo = request.getArParamNo() == null || request.getArParamNo().trim().isEmpty()
                ? null : request.getArParamNo().trim();
        request.setArParamNo(arParamNo);
        try {
            if (mapper.countDuplicate(request.getItemNo(), arParamNo) > 0) {
                return false;
            }
            if (arParamNo == null) {
                mapper.insertParam(request);
            } else {
                mapper.updateParam(request);
            }
            return true;
        } catch (Exception e) {
            log.error("Failed to save item param arParamNo={}", arParamNo, e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void deleteParam(String arParamNo) {
        try {
            mapper.deleteParam(arParamNo);
        } catch (Exception e) {
            log.error("Failed to delete item param arParamNo={}", arParamNo, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<ArItemParamDto> getArItemOptions(String type) {
        try {
            return mapper.selectArItemOptions(type);
        } catch (Exception e) {
            log.error("Failed to load AR item options type={}", type, e);
            throw e;
        }
    }
}
