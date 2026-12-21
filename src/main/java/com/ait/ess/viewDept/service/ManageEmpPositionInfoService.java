package com.ait.ess.viewDept.service;

import com.ait.ess.viewDept.dto.DeptPersonInfoDto;
import com.ait.ess.viewDept.dto.DeptPersonalInfoManageDto;
import com.ait.ess.viewDept.dto.ManageEmpPositionEmpInfoDto;
import com.ait.ess.viewDept.dto.ManageEmpPositionInfoDto;
import com.ait.ess.viewDept.dto.ManageEmpPositionInsideDto;

import java.io.IOException;
import java.util.List;

public interface ManageEmpPositionInfoService {
    /** /ess/viewDept/ManageEmpPositionInfoList. */
    List<ManageEmpPositionInfoDto> getList(ManageEmpPositionInfoDto params);

    /**
     * Xuất Excel danh sách trên theo file mẫu templates/report/&lt;template&gt;.xlsx.
     * template: 143 (danh sách), 357 (Promotion Standard), 362 (Education).
     */
    byte[] exportExcel(String template, ManageEmpPositionInfoDto params) throws IOException;

    /** /ess/viewDept/viewDeptPersonalInfoManageList. */
    List<DeptPersonalInfoManageDto> getDeptPersonalInfoList(ManageEmpPositionInfoDto params);

    /**
     * Xuất Excel thẻ nhân viên (kèm ảnh) theo file mẫu 141 (mặc định) hoặc 321 (tiếng Hàn).
     */
    byte[] exportDeptPersonalInfo(String template, ManageEmpPositionInfoDto params) throws IOException;

    /** Quá trình điều động nội bộ (popup ManageEmpPositionSinglList bản cũ). */
    List<ManageEmpPositionInsideDto> getInsideExperienceList(String personId);

    /** Thông tin đầu popup quá trình điều động. */
    ManageEmpPositionEmpInfoDto getEmpInfo(String personId);

    /** Popup thông tin nhân sự theo EMPID (viewDeptPersonalInfo bản cũ). */
    DeptPersonInfoDto getDeptPersonInfo(String empId);
}
