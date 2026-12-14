package com.ait.ess.viewDept.service;

import com.ait.ess.viewDept.dto.ManageCountInfoEmpDto;
import com.ait.ess.viewDept.dto.ManageCountInfoSummaryDto;
import com.ait.sy.sys.dto.DataTablesResponse;

import java.util.List;
import java.util.Map;

public interface ManageCountInfoService {

    ManageCountInfoSummaryDto getSummary(ManageCountInfoEmpDto params);

    DataTablesResponse<ManageCountInfoEmpDto> getPageList(ManageCountInfoEmpDto params);

    /** Cây phòng ban toàn công ty cho màn hình HR /hrm/empinfo/employeeSearch. */
    List<Map<String, Object>> getCompanyDepartments();
}
