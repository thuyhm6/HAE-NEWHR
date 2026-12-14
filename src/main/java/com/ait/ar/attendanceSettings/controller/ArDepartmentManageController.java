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

import com.ait.ar.attendanceSettings.dto.ArDepartmentManageDto;
import com.ait.ar.attendanceSettings.dto.ArDepartmentManageSaveItem;
import com.ait.ar.attendanceSettings.dto.ArDepartmentManageUnifyRequest;
import com.ait.ar.attendanceSettings.service.ArDepartmentManageService;
import com.ait.util.AngularIndexService;

/**
 * Quản lý khóa chấm công theo phòng ban (viewDepartManagerList) - port AttendanceKeeperCtroller dự án cũ.
 */
@Controller
@RequestMapping("/ar/attendanceSettings")
public class ArDepartmentManageController {
    private static final Logger log = LoggerFactory.getLogger(ArDepartmentManageController.class);

    @Autowired
    private ArDepartmentManageService service;

    @Autowired
    private AngularIndexService angularIndexService;

    @GetMapping("/viewDepartManagerList")
    public String viewDepartManagerList(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    /** Danh sách theo ngày (dd/MM/yyyy, trống = hôm nay) + phòng ban (tùy chọn gồm phòng con). */
    @GetMapping("/api/departmentManage/list")
    @ResponseBody
    public ResponseEntity<List<ArDepartmentManageDto>> list(@RequestParam(required = false) String lockDate,
                                                            @RequestParam(required = false) String deptNo,
                                                            @RequestParam(required = false, defaultValue = "false") boolean sonFlag) {
        return ResponseEntity.ok(service.getList(lockDate, deptNo, sonFlag));
    }

    /** Lưu cờ khóa từng dòng (addDepartManagerInfo). */
    @PostMapping("/api/departmentManage/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> save(@Valid @RequestBody List<ArDepartmentManageSaveItem> items) {
        Map<String, Object> result = new HashMap<>();
        try {
            service.saveFlags(items);
            result.put("success", true);
            result.put("messageKey", "alert.message.add_success");
        } catch (Exception e) {
            log.error("Failed to save department manage flags", e);
            result.put("success", false);
            result.put("messageKey", "alert.message.add_fail");
        }
        return ResponseEntity.ok(result);
    }

    /** Mở (flag=0) / đóng (flag=1) đồng loạt theo khoảng ngày (addDepartManagerUnifyInfo). */
    @PostMapping("/api/departmentManage/unify")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> unify(@Valid @RequestBody ArDepartmentManageUnifyRequest request) {
        Map<String, Object> result = new HashMap<>();
        try {
            service.saveUnify(request);
            result.put("success", true);
            result.put("messageKey", "alert.message.add_success");
        } catch (Exception e) {
            log.error("Failed to unify department manage flags deptNo={}", request.getDeptNo(), e);
            result.put("success", false);
            result.put("messageKey", "alert.message.add_fail");
        }
        return ResponseEntity.ok(result);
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
