package com.ait.ar.attendanceMintenance.service.impl;

import com.ait.ar.attendanceMintenance.dto.ArDetailCalculateDto;
import com.ait.ar.attendanceMintenance.dto.ArSupervisorOptionDto;
import com.ait.ar.attendanceMintenance.mapper.ArDetailCalculateMapper;
import com.ait.ar.attendanceMintenance.service.ArDetailCalculateService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ArDetailCalculateServiceImpl implements ArDetailCalculateService {

    private static final Logger log = LoggerFactory.getLogger(ArDetailCalculateServiceImpl.class);

    @Autowired
    private ArDetailCalculateMapper arDetailCalculateMapper;

    /**
     * Gọi AR_DETAIL_CAL_P giống dự án cũ (ArDetailCalulateDaoImpl#detailCalculate):
     * - dept: deptid + sonDeptFlag (YES/NO)
     * - emp: empid = personId
     * - supervisor: supervisorId
     * Ngày truyền dạng yyyy-MM-dd như WdatePicker cũ. Trả về chuỗi kết quả trong personId (INOUT).
     */
    @Override
    @Transactional(rollbackFor = Exception.class)
    public ArDetailCalculateDto runDetailCalculate(ArDetailCalculateDto params) {
        ArDetailCalculateDto p = params == null ? new ArDetailCalculateDto() : params;
        try {
            String caltype = safe(p.getCaltype()).toLowerCase();
            ArDetailCalculateDto call = new ArDetailCalculateDto();
            call.setCaltype(caltype);
            call.setFromDate(safe(p.getFromDate()));
            call.setToDate(safe(p.getToDate()));
            if ("dept".equals(caltype)) {
                call.setDeptId(safe(p.getDeptId()));
                call.setSonDeptFlag("YES".equalsIgnoreCase(safe(p.getSonDeptFlag())) ? "YES" : "NO");
            } else if ("emp".equals(caltype)) {
                call.setPersonId(safe(p.getPersonId()));
            } else if ("supervisor".equals(caltype)) {
                call.setSupervisorId(safe(p.getSupervisorId()));
            } else {
                throw new IllegalArgumentException("caltype không hợp lệ: " + caltype);
            }
            log.info("Bắt đầu AR_DETAIL_CAL_P: caltype={}, from={}, to={}, dept={}, son={}, supervisor={}, person={}",
                    caltype, call.getFromDate(), call.getToDate(), call.getDeptId(), call.getSonDeptFlag(),
                    call.getSupervisorId(), call.getPersonId());
            arDetailCalculateMapper.callDetailCalculateProcedure(call);
            log.info("Kết thúc AR_DETAIL_CAL_P, kết quả: {}", call.getPersonId());
            return call;
        } catch (Exception e) {
            log.error("Lỗi khi chạy AR_DETAIL_CAL_P với tham số {}", p, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<ArSupervisorOptionDto> getSupervisorList() {
        try {
            return arDetailCalculateMapper.selectSupervisorList();
        } catch (Exception e) {
            log.error("Lỗi khi lấy danh sách NV chấm công", e);
            throw e;
        }
    }

    private String safe(String value) {
        return value == null ? "" : value.trim();
    }
}
