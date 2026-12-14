package com.ait.ar.attendanceSettings.controller;

import java.io.IOException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import javax.servlet.http.HttpServletResponse;
import javax.validation.Valid;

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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseBody;

import com.ait.ar.attendanceSettings.dto.ArSupervisorDeptDto;
import com.ait.ar.attendanceSettings.dto.ArSupervisorDto;
import com.ait.ar.attendanceSettings.dto.ArSupervisorSaveRequest;
import com.ait.ar.attendanceSettings.service.ArSupervisorService;
import com.ait.exception.BaseException;
import com.ait.util.AngularIndexService;

/**
 * Người chấm công (viewAttendanceKeeper) - port AttendanceKeeperCtroller dự án cũ.
 */
@Controller
@RequestMapping("/ar/attendanceSettings")
public class ArSupervisorController {
    private static final Logger log = LoggerFactory.getLogger(ArSupervisorController.class);

    @Autowired
    private ArSupervisorService service;

    @Autowired
    private AngularIndexService angularIndexService;

    @GetMapping("/viewAttendanceKeeper")
    public String viewAttendanceKeeper(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    /** Danh sách người chấm công (viewAttendanceKeeper). */
    @GetMapping("/api/attendanceKeeper/list")
    @ResponseBody
    public ResponseEntity<List<ArSupervisorDto>> list(@RequestParam(required = false) String keyword,
                                                      @RequestParam(required = false) String deptNo,
                                                      @RequestParam(required = false) String empOffice) {
        return ResponseEntity.ok(service.getKeeperList(keyword, deptNo, empOffice));
    }

    /** Cây phòng ban kèm cờ đã phân quyền (getDeptTree?AR_SUPERVISOR_ID=). */
    @GetMapping("/api/attendanceKeeper/deptTree")
    @ResponseBody
    public ResponseEntity<List<ArSupervisorDeptDto>> deptTree(@RequestParam(required = false) String personId) {
        return ResponseEntity.ok(service.getDeptTree(personId));
    }

    /** Thêm/sửa người chấm công (addAttendanceKeeperInfo / updateAttendanceKeeperInfo). */
    @PostMapping("/api/attendanceKeeper/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> save(@Valid @RequestBody ArSupervisorSaveRequest request) {
        Map<String, Object> result = new HashMap<>();
        boolean isNew = !request.isEdit();
        try {
            service.saveKeeper(request);
            result.put("success", true);
            result.put("messageKey", isNew ? "alert.message.add_success" : "alert.message.update_success");
        } catch (BaseException e) {
            result.put("success", false);
            result.put("messageKey", e.getErrorCode());
            result.put("message", e.getUserMessage());
        } catch (Exception e) {
            log.error("Failed to save attendance keeper personId={}", request.getPersonId(), e);
            result.put("success", false);
            result.put("messageKey", isNew ? "alert.message.add_fail" : "alert.message.update_fail");
        }
        return ResponseEntity.ok(result);
    }

    /** Xóa người chấm công (deleteAttendanceKeeperInfo). */
    @PostMapping("/api/attendanceKeeper/delete")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> delete(@RequestParam String personId) {
        Map<String, Object> result = new HashMap<>();
        try {
            service.deleteKeeper(personId);
            result.put("success", true);
            result.put("messageKey", "alert.message.delete_success");
        } catch (Exception e) {
            log.error("Failed to delete attendance keeper personId={}", personId, e);
            result.put("success", false);
            result.put("messageKey", "alert.message.delete_fail");
        }
        return ResponseEntity.ok(result);
    }

    /** Phòng ban được phân quyền cho user đăng nhập - nhiều màn hình ESS/HRM dùng chung, giữ nguyên URL. */
    @GetMapping("/api/arSupervisor/authorized-departments")
    @ResponseBody
    public ResponseEntity<List<Map<String, Object>>> getAuthorizedDepartments() {
        return ResponseEntity.ok(service.getAuthorizedDepartments());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    @ResponseBody
    public ResponseEntity<Map<String, Object>> handleValidationException(MethodArgumentNotValidException e) {
        log.warn("Validation failed: {}", e.getMessage());
        Map<String, Object> response = new HashMap<>();
        response.put("success", false);
        response.put("messageKey", "common.requiredFields");
        response.put("message", e.getBindingResult().getFieldErrors().stream()
                .map(err -> err.getField() + ": " + err.getDefaultMessage())
                .reduce((a, b) -> a + "; " + b).orElse(""));
        return ResponseEntity.ok(response);
    }
}
