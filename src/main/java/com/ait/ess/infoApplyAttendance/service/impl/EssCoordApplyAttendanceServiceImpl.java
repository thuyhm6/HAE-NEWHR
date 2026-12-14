package com.ait.ess.infoApplyAttendance.service.impl;

import com.ait.ess.infoApplyAttendance.dto.EssCoordApplyAttendanceDto;
import com.ait.ess.infoApplyAttendance.mapper.EssCoordApplyAttendanceMapper;
import com.ait.ess.infoApplyAttendance.service.EssCoordApplyAttendanceService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class EssCoordApplyAttendanceServiceImpl implements EssCoordApplyAttendanceService {

    private static final Logger log = LoggerFactory.getLogger(EssCoordApplyAttendanceServiceImpl.class);

    @Autowired
    private EssCoordApplyAttendanceMapper mapper;

    /** Dự án cũ trả toàn bộ danh sách (DataTables phân trang phía client) - giữ nguyên. */
    @Override
    @Transactional(readOnly = true)
    public List<EssCoordApplyAttendanceDto> getList(EssCoordApplyAttendanceDto dto) {
        EssCoordApplyAttendanceDto p = dto == null ? new EssCoordApplyAttendanceDto() : dto;
        try {
            List<EssCoordApplyAttendanceDto> list = mapper.selectList(p);
            log.debug("[EssCoordApplyAttendance] getList {} dòng, filter={}", list.size(), p);
            return list;
        } catch (Exception e) {
            log.error("[EssCoordApplyAttendance] getList lỗi, filter={}", p, e);
            throw e;
        }
    }
}
