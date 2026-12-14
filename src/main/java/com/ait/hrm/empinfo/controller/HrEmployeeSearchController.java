package com.ait.hrm.empinfo.controller;

import com.ait.ess.viewDept.dto.ManageCountInfoEmpDto;
import com.ait.ess.viewDept.dto.ManageCountInfoSummaryDto;
import com.ait.ess.viewDept.service.ManageCountInfoService;
import com.ait.sy.sys.dto.DataTablesResponse;
import com.ait.util.AngularIndexService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseBody;

import javax.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import java.util.Map;

/**
 * Thống kê + tra cứu nhân viên TOÀN CÔNG TY cho người phụ trách HR (/hrm/empinfo/employeeSearch).
 * Giao diện/chức năng giống /ess/viewDept/ManageCountInfoList (EssViewDeptController) và dùng lại
 * nguyên ManageCountInfoService/Mapper; khác biệt duy nhất là luôn set allCompany = true để bỏ
 * điều kiện phân quyền phòng ban (quản lý phòng ban / AR_SUPERVISOR_INFO).
 */
@Controller
@RequestMapping("/hrm/empinfo")
public class HrEmployeeSearchController {

    private static final Logger log = LoggerFactory.getLogger(HrEmployeeSearchController.class);

    @Autowired
    private ManageCountInfoService manageCountInfoService;

    @Autowired
    private AngularIndexService angularIndexService;

    @GetMapping("/employeeSearch")
    public String viewEmployeeSearch(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/api/employeeSearch/summary")
    @ResponseBody
    public ResponseEntity<ManageCountInfoSummaryDto> getSummary(ManageCountInfoEmpDto params) {
        params.setAllCompany(true);
        log.debug("employeeSearch summary: deptNos={}, asOfDate={}", params.getDeptNos(), params.getAsOfDate());
        return ResponseEntity.ok(manageCountInfoService.getSummary(params));
    }

    @GetMapping("/api/employeeSearch/list")
    @ResponseBody
    public DataTablesResponse<ManageCountInfoEmpDto> getList(ManageCountInfoEmpDto params) {
        params.setAllCompany(true);
        return manageCountInfoService.getPageList(params);
    }

    /** Cây phòng ban toàn công ty (cùng định dạng id/text/parent với authorized-departments). */
    @GetMapping("/api/employeeSearch/departments")
    @ResponseBody
    public ResponseEntity<List<Map<String, Object>>> getDepartments() {
        return ResponseEntity.ok(manageCountInfoService.getCompanyDepartments());
    }
}
