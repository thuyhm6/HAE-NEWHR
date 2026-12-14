package com.ait.hrm.approve.controller;

import com.ait.ess.viewDept.service.ManageCountInfoService;
import com.ait.hrm.approve.dto.HrManageCountInfoDtos;
import com.ait.hrm.approve.service.HrManageCountInfoService;
import com.ait.util.AngularIndexService;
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
 * Quản lý thống kê nhân sự TOÀN CÔNG TY cho người phụ trách HR (/hrm/approve/ManageCountInfoList).
 * Danh sách nhân viên với cột mặc định (Họ tên, ID, Chức vụ, Team/Part/Cell, Ngày nghỉ việc, Ngày vào công ty,
 * Loại hợp đồng hiện tại) + các cột tùy chọn lấy từ HR_EMPLOYEE, HR_PERSONAL_INFO, HR_EDUCATION,
 * HR_ADDRESS_MATTERS, HR_EMERGENCY_ADDRESS, HR_FAMILY, HR_CONTRACT. Xuất Excel làm ở frontend (xlsx)
 * bằng cách gọi API list với length = 0 (lấy toàn bộ).
 */
@Controller
@RequestMapping("/hrm/approve")
public class HrManageCountInfoController {

    @Autowired
    private HrManageCountInfoService hrManageCountInfoService;

    @Autowired
    private ManageCountInfoService manageCountInfoService;

    @Autowired
    private AngularIndexService angularIndexService;

    @GetMapping("/ManageCountInfoList")
    public String viewManageCountInfoList(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/api/hrManageCountInfo/list")
    @ResponseBody
    public ResponseEntity<?> getList(HrManageCountInfoDtos.Filter filter) {
        if (!HrManageCountInfoDtos.isValidDate(filter.getJoinDateFrom())
                || !HrManageCountInfoDtos.isValidDate(filter.getJoinDateTo())
                || !HrManageCountInfoDtos.isValidDate(filter.getLeftDateFrom())
                || !HrManageCountInfoDtos.isValidDate(filter.getLeftDateTo())) {
            return badRequest("hmci.msg.invalidDate", "Ngày không hợp lệ (DD/MM/YYYY)");
        }
        return ResponseEntity.ok(hrManageCountInfoService.getPageList(filter));
    }

    /** Cây phòng ban toàn công ty (dùng lại ManageCountInfoService - định dạng id/text/parent). */
    @GetMapping("/api/hrManageCountInfo/departments")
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
