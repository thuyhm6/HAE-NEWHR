package com.ait.ar.attendanceSettings.service.impl;

import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ait.ar.attendanceSettings.dto.ArDepartmentManageDto;
import com.ait.ar.attendanceSettings.dto.ArDepartmentManageSaveItem;
import com.ait.ar.attendanceSettings.dto.ArDepartmentManageUnifyRequest;
import com.ait.ar.attendanceSettings.mapper.ArDepartmentManageMapper;
import com.ait.ar.attendanceSettings.service.ArDepartmentManageService;

/**
 * Quản lý khóa chấm công phòng ban - port AttendanceKeeperSer (getDepartmentManageList,
 * addDepartManagerInfo, addDepartManagerUnifyInfo) dự án cũ.
 */
@Service
public class ArDepartmentManageServiceImpl implements ArDepartmentManageService {
    private static final Logger log = LoggerFactory.getLogger(ArDepartmentManageServiceImpl.class);

    @Autowired
    private ArDepartmentManageMapper mapper;

    @Override
    @Transactional(readOnly = true)
    public List<ArDepartmentManageDto> getList(String lockDate, String deptNo, boolean sonFlag) {
        log.debug("getList lockDate={}, deptNo={}, sonFlag={}", lockDate, deptNo, sonFlag);
        try {
            return mapper.selectList(blankToNull(lockDate), blankToNull(deptNo), sonFlag);
        } catch (Exception e) {
            log.error("Lỗi lấy danh sách khóa chấm công phòng ban lockDate={}, deptNo={}", lockDate, deptNo, e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int saveFlags(List<ArDepartmentManageSaveItem> items) {
        log.info("saveFlags count={}", items == null ? 0 : items.size());
        try {
            int total = 0;
            if (items != null) {
                for (ArDepartmentManageSaveItem item : items) {
                    total += mapper.updateFlags(item);
                }
            }
            return total;
        } catch (Exception e) {
            log.error("Lỗi lưu cờ khóa chấm công phòng ban", e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int saveUnify(ArDepartmentManageUnifyRequest request) {
        log.info("saveUnify deptNo={}, {}~{}, flag={}, sonFlag={}", request.getDeptNo(), request.getStartDate(),
                request.getEndDate(), request.getFlag(), request.isSonFlag());
        try {
            return mapper.updateUnify(request);
        } catch (Exception e) {
            log.error("Lỗi mở/đóng đồng loạt khóa chấm công deptNo={}", request.getDeptNo(), e);
            throw e;
        }
    }

    private static String blankToNull(String s) {
        return s == null || s.trim().isEmpty() ? null : s.trim();
    }
}
