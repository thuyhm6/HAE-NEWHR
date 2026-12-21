package com.ait.sy.empSearch.service.impl;

import com.ait.sy.empSearch.dto.EmpSearchDeptDto;
import com.ait.sy.empSearch.dto.EmpSearchDto;
import com.ait.sy.empSearch.mapper.EmpSearchMapper;
import com.ait.sy.empSearch.service.EmpSearchService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class EmpSearchServiceImpl implements EmpSearchService {
    private static final Logger log = LoggerFactory.getLogger(EmpSearchServiceImpl.class);

    @Autowired
    private EmpSearchMapper mapper;

    @Override
    @Transactional(readOnly = true)
    public List<EmpSearchDto> getEmployeeList(String keyword, String deptNo, String status, boolean includeAdmin,
                                              boolean authorizedOnly) {
        try {
            return mapper.selectEmployeeList(trimToNull(keyword), trimToNull(deptNo), trimToNull(status), includeAdmin,
                    authorizedOnly);
        } catch (Exception e) {
            log.error("Lỗi tìm nhân viên keyword={}, deptNo={}, status={}, authorizedOnly={}", keyword, deptNo, status,
                    authorizedOnly, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<EmpSearchDeptDto> getDeptList() {
        try {
            return mapper.selectDeptList();
        } catch (Exception e) {
            log.error("Lỗi lấy danh sách phòng ban cho popup tìm nhân viên", e);
            throw e;
        }
    }

    private static String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
