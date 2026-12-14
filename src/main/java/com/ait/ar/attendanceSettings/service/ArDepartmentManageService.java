package com.ait.ar.attendanceSettings.service;

import java.util.List;

import com.ait.ar.attendanceSettings.dto.ArDepartmentManageDto;
import com.ait.ar.attendanceSettings.dto.ArDepartmentManageSaveItem;
import com.ait.ar.attendanceSettings.dto.ArDepartmentManageUnifyRequest;

public interface ArDepartmentManageService {

    List<ArDepartmentManageDto> getList(String lockDate, String deptNo, boolean sonFlag);

    int saveFlags(List<ArDepartmentManageSaveItem> items);

    int saveUnify(ArDepartmentManageUnifyRequest request);
}
