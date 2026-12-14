package com.ait.ess.viewDept.service.impl;

import com.ait.ess.viewDept.dto.UseOfAnnualLeaveDto;
import com.ait.ess.viewDept.mapper.UseOfAnnualLeaveMapper;
import com.ait.ess.viewDept.service.UseOfAnnualLeaveService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Tình hình sử dụng phép năm (nội vụ và trưởng bộ phận) - port từ
 * viewDeptPerCtroller#viewUseOfAnnualLeaveList / ViewDeptPerSerImpl#viewUseOfAnnualLeaveList dự án cũ.
 */
@Service
public class UseOfAnnualLeaveServiceImpl implements UseOfAnnualLeaveService {

    private static final Logger log = LoggerFactory.getLogger(UseOfAnnualLeaveServiceImpl.class);

    @Autowired
    private UseOfAnnualLeaveMapper mapper;

    @Override
    @Transactional(readOnly = true)
    public List<UseOfAnnualLeaveDto> getList(String keyword, String deptNos, String empOffice, String empTypeCode,
            String varYear) {
        String year = isBlank(varYear) ? String.valueOf(LocalDate.now().getYear()) : varYear.trim();
        log.debug("getList keyword={}, deptNos={}, empOffice={}, empTypeCode={}, varYear={}", keyword, deptNos,
                empOffice, empTypeCode, year);
        try {
            Map<String, Object> params = new HashMap<>();
            params.put("keyword", trimToNull(keyword));
            params.put("deptNos", trimToNull(deptNos));
            params.put("empOffice", trimToNull(empOffice));
            params.put("empTypeCode", trimToNull(empTypeCode));
            params.put("varYear", year);
            return mapper.selectList(params);
        } catch (Exception e) {
            log.error("Lỗi tải tình hình sử dụng phép năm varYear={}", year, e);
            throw e;
        }
    }

    private static boolean isBlank(String s) {
        return s == null || s.trim().isEmpty();
    }

    private static String trimToNull(String s) {
        return isBlank(s) ? null : s.trim();
    }
}
