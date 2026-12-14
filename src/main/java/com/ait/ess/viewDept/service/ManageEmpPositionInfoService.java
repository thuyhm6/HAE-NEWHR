package com.ait.ess.viewDept.service;

import com.ait.ess.viewDept.dto.DeptPersonInfoDto;
import com.ait.ess.viewDept.dto.DeptPersonalInfoManageDto;
import com.ait.ess.viewDept.dto.ManageEmpPositionEmpInfoDto;
import com.ait.ess.viewDept.dto.ManageEmpPositionInfoDto;
import com.ait.ess.viewDept.dto.ManageEmpPositionInsideDto;

import java.util.List;

public interface ManageEmpPositionInfoService {
    /** /ess/viewDept/ManageEmpPositionInfoList. */
    List<ManageEmpPositionInfoDto> getList(ManageEmpPositionInfoDto params);

    /** /ess/viewDept/viewDeptPersonalInfoManageList. */
    List<DeptPersonalInfoManageDto> getDeptPersonalInfoList(ManageEmpPositionInfoDto params);

    /** Quá trình điều động nội bộ (popup ManageEmpPositionSinglList bản cũ). */
    List<ManageEmpPositionInsideDto> getInsideExperienceList(String personId);

    /** Thông tin đầu popup quá trình điều động. */
    ManageEmpPositionEmpInfoDto getEmpInfo(String personId);

    /** Popup thông tin nhân sự theo EMPID (viewDeptPersonalInfo bản cũ). */
    DeptPersonInfoDto getDeptPersonInfo(String empId);
}
