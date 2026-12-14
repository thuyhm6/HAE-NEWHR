package com.ait.ar.attendanceSettings.service.impl;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ait.ar.attendanceSettings.dto.ArSupervisorDeptDto;
import com.ait.ar.attendanceSettings.dto.ArSupervisorDto;
import com.ait.ar.attendanceSettings.dto.ArSupervisorSaveRequest;
import com.ait.ar.attendanceSettings.mapper.ArSupervisorMapper;
import com.ait.ar.attendanceSettings.service.ArSupervisorService;
import com.ait.exception.BusinessException;

/**
 * Người chấm công - port AttendanceKeeperSer/AttendanceKeeperDaoImpl dự án cũ.
 */
@Service
public class ArSupervisorServiceImpl implements ArSupervisorService {
    private static final Logger log = LoggerFactory.getLogger(ArSupervisorServiceImpl.class);

    @Autowired
    private ArSupervisorMapper mapper;

    @Override
    @Transactional(readOnly = true)
    public List<ArSupervisorDto> getKeeperList(String keyword, String deptNo, String empOffice) {
        log.debug("getKeeperList keyword={}, deptNo={}, empOffice={}", keyword, deptNo, empOffice);
        try {
            return mapper.selectKeeperList(trim(keyword), trim(deptNo), trim(empOffice));
        } catch (Exception e) {
            log.error("Lỗi lấy danh sách người chấm công keyword={}, deptNo={}", keyword, deptNo, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<ArSupervisorDeptDto> getDeptTree(String personId) {
        log.debug("getDeptTree personId={}", personId);
        try {
            return mapper.selectDeptTree(trim(personId));
        } catch (Exception e) {
            log.error("Lỗi lấy cây phòng ban của người chấm công personId={}", personId, e);
            throw e;
        }
    }

    /**
     * Thêm/sửa: giống dự án cũ - ghi AR_SUPERVISOR rồi xóa toàn bộ AR_SUPERVISOR_INFO cũ và insert lại
     * các phòng ban được chọn (bản cũ khi thêm không xóa INFO cũ nên có thể sinh dòng trùng - đã sửa).
     */
    @Override
    @Transactional(rollbackFor = Exception.class)
    public void saveKeeper(ArSupervisorSaveRequest request) throws BusinessException {
        String personId = trim(request.getPersonId());
        log.info("saveKeeper personId={}, edit={}, deptCount={}", personId, request.isEdit(),
                request.getDeptNos() == null ? 0 : request.getDeptNos().size());
        try {
            if (personId == null) {
                throw new BusinessException("common.requiredFields", "Thiếu nhân viên");
            }
            if (mapper.countSupervisor(personId) > 0) {
                mapper.updateSupervisor(personId);
            } else {
                mapper.insertSupervisor(personId);
            }
            mapper.deleteSupervisorInfo(personId);
            Set<String> deptNos = new LinkedHashSet<>();
            if (request.getDeptNos() != null) {
                for (String d : request.getDeptNos()) {
                    String v = trim(d);
                    if (v != null) {
                        deptNos.add(v);
                    }
                }
            }
            for (String deptNo : deptNos) {
                mapper.insertSupervisorInfo(personId, deptNo);
            }
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            log.error("Lỗi lưu người chấm công personId={}", personId, e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void deleteKeeper(String personId) {
        log.info("deleteKeeper personId={}", personId);
        try {
            mapper.deleteSupervisorInfo(personId);
            mapper.deleteSupervisor(personId);
        } catch (Exception e) {
            log.error("Lỗi xóa người chấm công personId={}", personId, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<Map<String, Object>> getAuthorizedDepartments() {
        try {
            return mapper.getAuthorizedDepartments();
        } catch (Exception e) {
            log.error("Lỗi lấy phòng ban được phân quyền", e);
            throw e;
        }
    }

    private static String trim(String s) {
        if (s == null) {
            return null;
        }
        String t = s.trim();
        return t.isEmpty() ? null : t;
    }
}
