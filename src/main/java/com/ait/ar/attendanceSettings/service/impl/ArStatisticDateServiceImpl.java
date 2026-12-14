package com.ait.ar.attendanceSettings.service.impl;

import com.ait.ar.attendanceSettings.dto.ArStatisticDateDto;
import com.ait.ar.attendanceSettings.dto.ArStatisticDateSaveRequest;
import com.ait.ar.attendanceSettings.mapper.ArStatisticDateMapper;
import com.ait.ar.attendanceSettings.service.ArStatisticDateService;
import com.ait.exception.ValidationException;
import com.ait.sy.sys.service.SyLanguageNameService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ArStatisticDateServiceImpl implements ArStatisticDateService {

    private static final Logger log = LoggerFactory.getLogger(ArStatisticDateServiceImpl.class);

    @Autowired
    private ArStatisticDateMapper mapper;

    @Autowired
    private SyLanguageNameService languageNameService;

    @Override
    @Transactional(readOnly = true)
    public List<ArStatisticDateDto> getCycleList(String statName) {
        try {
            return mapper.selectCycleList(trim(statName));
        } catch (Exception e) {
            log.error("Failed to load cycle list statName={}", statName, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public ArStatisticDateDto getCycle(String statNo) {
        try {
            ArStatisticDateDto dto = mapper.selectCycleByNo(statNo);
            if (dto != null) {
                dto.setNames(languageNameService.getLanguageNames(statNo));
            }
            return dto;
        } catch (Exception e) {
            log.error("Failed to load cycle statNo={}", statNo, e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void saveCycle(ArStatisticDateSaveRequest request) throws ValidationException {
        if (!languageNameService.isComplete(request.getNames())) {
            throw new ValidationException("names", "Tên đa ngôn ngữ là bắt buộc");
        }
        try {
            String statNo = trim(request.getStatNo());
            if (statNo == null) {
                // Bản cũ: SyLanguageDao.saveSyGlobalName sinh NO từ SY_GLOBAL_NO_SEQ rồi dùng làm STAT_NO.
                statNo = languageNameService.nextNo();
                languageNameService.saveLanguageNames(statNo, request.getNames());
                mapper.insertCycle(statNo, request.getStartDay(), request.getEndDay(), request.getActivity());
            } else {
                languageNameService.saveLanguageNames(statNo, request.getNames());
                mapper.updateCycle(statNo, request.getStartDay(), request.getEndDay(), request.getActivity());
            }
        } catch (Exception e) {
            log.error("Failed to save cycle statNo={}", request.getStatNo(), e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public boolean deleteCycle(String statNo) {
        try {
            if (mapper.countParamByStatNo(statNo) > 0) {
                return false;
            }
            languageNameService.deleteLanguageNames(statNo);
            mapper.deleteCycle(statNo);
            return true;
        } catch (Exception e) {
            log.error("Failed to delete cycle statNo={}", statNo, e);
            throw e;
        }
    }

    private static String trim(String value) {
        return value == null || value.trim().isEmpty() ? null : value.trim();
    }
}
