package com.ait.ar.attendanceSettings.service.impl;

import com.ait.ar.attendanceSettings.dto.ArStatisticDateParamDto;
import com.ait.ar.attendanceSettings.dto.ArStatisticDateParamSaveRequest;
import com.ait.ar.attendanceSettings.mapper.ArStatisticDateParamMapper;
import com.ait.ar.attendanceSettings.service.ArStatisticDateParamService;
import com.ait.exception.ValidationException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
public class ArStatisticDateParamServiceImpl implements ArStatisticDateParamService {

    private static final Logger log = LoggerFactory.getLogger(ArStatisticDateParamServiceImpl.class);
    private static final DateTimeFormatter DMY = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    @Autowired
    private ArStatisticDateParamMapper mapper;

    @Override
    @Transactional(readOnly = true)
    public List<ArStatisticDateParamDto> getParamList(String aliasName) {
        try {
            return mapper.selectParamList(aliasName == null ? null : aliasName.trim());
        } catch (Exception e) {
            log.error("Failed to load cycle param list aliasName={}", aliasName, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public ArStatisticDateParamDto getParam(String paramNo) {
        try {
            return mapper.selectParamByNo(paramNo);
        } catch (Exception e) {
            log.error("Failed to load cycle param paramNo={}", paramNo, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public String getCurrentCompanyName() {
        try {
            return mapper.selectCurrentCompanyName();
        } catch (Exception e) {
            log.error("Failed to load current company name", e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public boolean saveParam(ArStatisticDateParamSaveRequest request) throws ValidationException {
        LocalDate start = LocalDate.parse(request.getStartDate(), DMY);
        LocalDate end = LocalDate.parse(request.getEndDate(), DMY);
        if (start.isAfter(end)) {
            throw new ValidationException("ar.alert.message.startDate_endDate", "Ngày bắt đầu lớn hơn ngày kết thúc");
        }
        String paramNo = request.getParamNo() == null || request.getParamNo().trim().isEmpty()
                ? null : request.getParamNo().trim();
        try {
            if (mapper.countDuplicate(request.getStatNo(), paramNo) > 0) {
                return false;
            }
            if (paramNo == null) {
                mapper.insertParam(request.getStatNo(), request.getStartDate(), request.getEndDate(),
                        request.getActivity());
            } else {
                mapper.updateParam(paramNo, request.getStatNo(), request.getStartDate(), request.getEndDate(),
                        request.getActivity());
            }
            return true;
        } catch (Exception e) {
            log.error("Failed to save cycle param paramNo={}", paramNo, e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void deleteParam(String paramNo) {
        try {
            mapper.deleteParam(paramNo);
        } catch (Exception e) {
            log.error("Failed to delete cycle param paramNo={}", paramNo, e);
            throw e;
        }
    }
}
