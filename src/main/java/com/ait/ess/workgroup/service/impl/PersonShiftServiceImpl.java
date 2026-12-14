package com.ait.ess.workgroup.service.impl;

import com.ait.ess.workgroup.dto.PersonShiftDto;
import com.ait.ess.workgroup.mapper.PersonShiftMapper;
import com.ait.ess.workgroup.service.PersonShiftService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
public class PersonShiftServiceImpl implements PersonShiftService {

    private static final Logger log = LoggerFactory.getLogger(PersonShiftServiceImpl.class);

    @Autowired
    private PersonShiftMapper personShiftMapper;

    /**
     * Port từ PersonShiftSerImpl#viewPersonShiftList dự án cũ: nếu không truyền cả 2 ngày
     * thì mặc định từ ngày đầu đến ngày cuối của tháng hiện tại.
     */
    @Override
    @Transactional(readOnly = true)
    public List<PersonShiftDto> getPersonShift(PersonShiftDto dto) {
        try {
            if (isBlank(dto.getStartDate()) && isBlank(dto.getEndDate())) {
                LocalDate today = LocalDate.now();
                dto.setStartDate(today.withDayOfMonth(1).toString());
                dto.setEndDate(today.withDayOfMonth(today.lengthOfMonth()).toString());
            }
            log.debug("getPersonShift startDate={}, endDate={}", dto.getStartDate(), dto.getEndDate());
            return personShiftMapper.selectPersonShift(dto);
        } catch (Exception e) {
            log.error("Lỗi khi tải lịch ca cá nhân startDate={}, endDate={}", dto.getStartDate(), dto.getEndDate(), e);
            throw e;
        }
    }

    private static boolean isBlank(String s) {
        return s == null || s.trim().isEmpty();
    }
}
