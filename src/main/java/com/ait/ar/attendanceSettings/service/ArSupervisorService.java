package com.ait.ar.attendanceSettings.service;

import java.util.List;
import java.util.Map;

import com.ait.ar.attendanceSettings.dto.ArSupervisorDeptDto;
import com.ait.ar.attendanceSettings.dto.ArSupervisorDto;
import com.ait.ar.attendanceSettings.dto.ArSupervisorSaveRequest;
import com.ait.exception.BusinessException;

public interface ArSupervisorService {

    List<ArSupervisorDto> getKeeperList(String keyword, String deptNo, String empOffice);

    List<ArSupervisorDeptDto> getDeptTree(String personId);

    void saveKeeper(ArSupervisorSaveRequest request) throws BusinessException;

    void deleteKeeper(String personId);

    List<Map<String, Object>> getAuthorizedDepartments();
}
