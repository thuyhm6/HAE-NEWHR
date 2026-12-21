package com.ait.hrm.approve.controller;

import com.ait.ess.viewDept.service.ManageCountInfoService;
import com.ait.hrm.approve.dto.HrManageCountInfoDtos;
import com.ait.exception.ValidationException;
import com.ait.hrm.approve.service.HrManageCountInfoService;
import com.ait.util.AngularIndexService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseBody;

import javax.servlet.http.HttpServletResponse;
import javax.validation.Valid;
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

    private static final Logger log = LoggerFactory.getLogger(HrManageCountInfoController.class);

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

    // ===== Biểu mẫu cột hiển thị (lưu theo người dùng đăng nhập) =====

    @GetMapping("/api/hrManageCountInfo/templates")
    @ResponseBody
    public ResponseEntity<List<HrManageCountInfoDtos.ColumnTemplate>> getTemplates() {
        return ResponseEntity.ok(hrManageCountInfoService.getTemplates());
    }

    @PostMapping("/api/hrManageCountInfo/templates/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> saveTemplate(
            @Valid @RequestBody HrManageCountInfoDtos.TemplateSaveRequest request) {
        Map<String, Object> body = new HashMap<>();
        try {
            body.put("template", hrManageCountInfoService.saveTemplate(request));
            body.put("success", true);
            body.put("messageKey", "common.saveSuccess");
            body.put("message", "Lưu thành công!");
        } catch (ValidationException e) {
            body.put("success", false);
            body.put("messageKey", e.getErrorCode());
            body.put("message", e.getUserMessage());
        }
        return ResponseEntity.ok(body);
    }

    @PostMapping("/api/hrManageCountInfo/templates/delete")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> deleteTemplate(
            @Valid @RequestBody HrManageCountInfoDtos.TemplateDeleteRequest request) {
        boolean deleted = hrManageCountInfoService.deleteTemplate(request.getTemplateNo());
        Map<String, Object> body = new HashMap<>();
        body.put("success", deleted);
        body.put("messageKey", deleted ? "common.deleteSuccess" : "hmci.template.msg.notFound");
        body.put("message", deleted ? "Xóa thành công!" : "Không tìm thấy biểu mẫu");
        return ResponseEntity.ok(body);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    @ResponseBody
    public ResponseEntity<Map<String, Object>> handleValidationException(MethodArgumentNotValidException e) {
        log.warn("Validation failed: {}", e.getMessage());
        Map<String, Object> body = new HashMap<>();
        body.put("success", false);
        body.put("messageKey", "hmci.template.msg.invalid");
        body.put("message", e.getBindingResult().getFieldErrors().stream()
                .map(err -> err.getField() + ": " + err.getDefaultMessage())
                .reduce((a, b) -> a + "; " + b).orElse(""));
        body.put("errors", e.getBindingResult().getFieldErrors().stream()
                .map(err -> err.getField() + ": " + err.getDefaultMessage())
                .toArray(String[]::new));
        return ResponseEntity.ok(body);
    }

    private static ResponseEntity<Map<String, Object>> badRequest(String messageKey, String message) {
        Map<String, Object> body = new HashMap<>();
        body.put("success", false);
        body.put("messageKey", messageKey);
        body.put("message", message);
        return ResponseEntity.badRequest().body(body);
    }
}
