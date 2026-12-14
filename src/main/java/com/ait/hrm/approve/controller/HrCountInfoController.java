package com.ait.hrm.approve.controller;

import com.ait.ess.viewDept.dto.MonthCountInfoDtos;
import com.ait.ess.viewDept.service.ManageCountInfoService;
import com.ait.ess.viewDept.service.MonthCountInfoService;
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
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Thống kê vào làm / nghỉ việc theo tháng TOÀN CÔNG TY cho người phụ trách HR (/hrm/approve/hrCountInfoList).
 * Giao diện/chức năng giống /ess/viewDept/monthCountInfoList (EssViewDeptController) và dùng lại nguyên
 * MonthCountInfoService/Mapper; khác biệt duy nhất là luôn set allCompany = true để bỏ điều kiện phân quyền
 * phòng ban (quản lý phòng ban / AR_SUPERVISOR_INFO). Cách làm giống HrEmployeeSearchController.
 */
@Controller
@RequestMapping("/hrm/approve")
public class HrCountInfoController {

    private static final Logger log = LoggerFactory.getLogger(HrCountInfoController.class);

    @Autowired
    private MonthCountInfoService monthCountInfoService;

    @Autowired
    private ManageCountInfoService manageCountInfoService;

    @Autowired
    private AngularIndexService angularIndexService;

    @GetMapping("/hrCountInfoList")
    public String viewHrCountInfoList(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/api/hrCountInfo/summary")
    @ResponseBody
    public ResponseEntity<?> getSummary(MonthCountInfoDtos.Filter filter) {
        filter.setAllCompany(true);
        if (!MonthCountInfoDtos.isValidYear(filter.getYear())) {
            return badRequest("mcil.msg.invalidYear", "Năm không hợp lệ");
        }
        log.debug("hrCountInfoList summary: year={}, deptNos={}", filter.getYear(), filter.getDeptNos());
        return ResponseEntity.ok(monthCountInfoService.getSummary(filter));
    }

    @GetMapping("/api/hrCountInfo/empList")
    @ResponseBody
    public ResponseEntity<?> getEmpList(MonthCountInfoDtos.Filter filter) {
        filter.setAllCompany(true);
        if (!MonthCountInfoDtos.isValidYear(filter.getYear())) {
            return badRequest("mcil.msg.invalidYear", "Năm không hợp lệ");
        }
        if (!MonthCountInfoDtos.isValidEmpQuery(filter)) {
            return badRequest("mcil.msg.invalidParam", "Tham số không hợp lệ");
        }
        return ResponseEntity.ok(monthCountInfoService.getEmpList(filter));
    }

    /** Cây phòng ban toàn công ty (dùng lại ManageCountInfoService - cùng định dạng id/text/parent). */
    @GetMapping("/api/hrCountInfo/departments")
    @ResponseBody
    public ResponseEntity<List<Map<String, Object>>> getDepartments() {
        return ResponseEntity.ok(manageCountInfoService.getCompanyDepartments());
    }

    private static ResponseEntity<Map<String, Object>> badRequest(String messageKey, String message) {
        Map<String, Object> body = new HashMap<>();
        body.put("success", false);
        body.put("messageKey", messageKey);
        body.put("message", message);
        return ResponseEntity.badRequest().body(body);
    }
}
