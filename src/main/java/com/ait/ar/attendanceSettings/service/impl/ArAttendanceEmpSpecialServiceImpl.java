package com.ait.ar.attendanceSettings.service.impl;

import com.ait.ar.attendanceSettings.dto.ArAttendanceEmpSpecialDto;
import com.ait.ar.attendanceSettings.dto.ArAttendanceEmpSpecialSaveRequest;
import com.ait.ar.attendanceSettings.mapper.ArAttendanceEmpSpecialMapper;
import com.ait.ar.attendanceSettings.service.ArAttendanceEmpSpecialService;
import com.ait.exception.BusinessException;
import com.ait.sy.sys.dto.DataTablesResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.text.ParseException;
import java.text.SimpleDateFormat;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Port từ ArAttendanceEmpSpecialSerImpl dự án cũ (getEmpSpecialList / saveEmpSpecial / deleteEmpSpecial).
 */
@Service
public class ArAttendanceEmpSpecialServiceImpl implements ArAttendanceEmpSpecialService {

    private static final Logger log = LoggerFactory.getLogger(ArAttendanceEmpSpecialServiceImpl.class);
    private static final BigDecimal MAX_ALLOW_DAYS = new BigDecimal("99999.99");

    static final String KEY_DATE_INVALID = "ar.attendanceEmpSpecial.alert.dateInvalid";
    static final String KEY_DAYS_INVALID = "ar.attendanceEmpSpecial.alert.daysInvalid";
    static final String KEY_EMP_NOT_FOUND = "ar.attendanceEmpSpecial.alert.empNotFound";
    static final String KEY_OVERLAP = "ar.attendanceEmpSpecial.alert.overlap";

    @Autowired
    private ArAttendanceEmpSpecialMapper mapper;

    @Override
    @Transactional(readOnly = true)
    public DataTablesResponse<ArAttendanceEmpSpecialDto> getPageList(ArAttendanceEmpSpecialDto params, int draw) {
        try {
            int total = mapper.countList(params);
            List<ArAttendanceEmpSpecialDto> data = total > 0 ? mapper.selectListPage(params) : Collections.emptyList();
            return new DataTablesResponse<>(draw, total, total, data);
        } catch (Exception e) {
            log.error("[ArAttendanceEmpSpecialService] getPageList error, params={}", params, e);
            return new DataTablesResponse<>(draw, "Lỗi hệ thống khi tải danh sách phép thêm cho nhân viên.");
        }
    }

    @Override
    @Transactional(readOnly = true)
    public ArAttendanceEmpSpecialDto getById(String id) {
        try {
            return mapper.selectById(id);
        } catch (Exception e) {
            log.error("[ArAttendanceEmpSpecialService] getById error, id={}", id, e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void save(ArAttendanceEmpSpecialSaveRequest request) throws BusinessException {
        String id = trim(request.getId());
        String empId = trim(request.getEmpId());
        String startDate = trim(request.getStartDate());
        String endDate = trim(request.getEndDate());
        log.info("[ArAttendanceEmpSpecialService] save id={}, empId={}, {} ~ {}, allowDays={}",
                id, empId, startDate, endDate, request.getAllowDays());

        if (empId.isEmpty() || startDate.isEmpty()) {
            throw new BusinessException(KEY_DATE_INVALID, "Ngày không hợp lệ");
        }
        // Số ngày phép được sử dụng: 0 ~ 99999.99, tối đa 2 chữ số thập phân
        BigDecimal allowDays;
        try {
            allowDays = new BigDecimal(trim(request.getAllowDays()));
        } catch (NumberFormatException e) {
            throw new BusinessException(KEY_DAYS_INVALID, "Số ngày phép không hợp lệ");
        }
        if (allowDays.signum() < 0 || allowDays.compareTo(MAX_ALLOW_DAYS) > 0 || allowDays.scale() > 2) {
            throw new BusinessException(KEY_DAYS_INVALID, "Số ngày phép không hợp lệ");
        }
        try {
            SimpleDateFormat sdf = new SimpleDateFormat("dd/MM/yyyy");
            sdf.setLenient(false);
            if (!endDate.isEmpty() && sdf.parse(endDate).before(sdf.parse(startDate))) {
                throw new BusinessException(KEY_DATE_INVALID, "Ngày kết thúc phải >= ngày bắt đầu");
            }
        } catch (ParseException e) {
            throw new BusinessException(KEY_DATE_INVALID, "Ngày không hợp lệ");
        }

        Map<String, Object> params = new HashMap<>();
        params.put("id", id);
        params.put("empId", empId);
        params.put("startDate", startDate);
        params.put("endDate", endDate);
        params.put("allowDays", allowDays.toPlainString());

        try {
            if (mapper.countEmp(empId) == 0) {
                throw new BusinessException(KEY_EMP_NOT_FOUND, "Không tìm thấy nhân viên");
            }
            if (mapper.countOverlap(params) > 0) {
                throw new BusinessException(KEY_OVERLAP, "Trùng khoảng thời gian");
            }
            if (id.isEmpty()) {
                mapper.insert(params);
            } else {
                mapper.update(params);
            }
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            log.error("[ArAttendanceEmpSpecialService] save error, params={}", params, e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int delete(List<String> ids) {
        log.info("[ArAttendanceEmpSpecialService] delete ids={}", ids);
        try {
            int count = 0;
            for (String id : ids) {
                count += mapper.deleteById(id);
            }
            return count;
        } catch (Exception e) {
            log.error("[ArAttendanceEmpSpecialService] delete error, ids={}", ids, e);
            throw e;
        }
    }

    private static String trim(String value) {
        return value == null ? "" : value.trim();
    }
}
