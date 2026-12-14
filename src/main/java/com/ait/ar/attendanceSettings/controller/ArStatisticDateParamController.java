package com.ait.ar.attendanceSettings.controller;

import com.ait.ar.attendanceSettings.dto.ArStatisticDateParamDto;
import com.ait.ar.attendanceSettings.dto.ArStatisticDateParamSaveRequest;
import com.ait.ar.attendanceSettings.service.ArStatisticDateParamService;
import com.ait.exception.BaseException;
import com.ait.util.AngularIndexService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;

import javax.servlet.http.HttpServletResponse;
import javax.validation.Valid;
import java.io.IOException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Tham số khoảng thời gian (/ar/attendanceSettings/viewCycleParameter) - port từ
 * CycleCtroller#viewCycleParameter/addCycleParamInfo/updateCycleParamInfo/deleteCycleParamInfo.
 */
@Controller
@RequestMapping("/ar/attendanceSettings")
public class ArStatisticDateParamController {

    private static final Logger log = LoggerFactory.getLogger(ArStatisticDateParamController.class);

    @Autowired
    private ArStatisticDateParamService service;

    @Autowired
    private AngularIndexService angularIndexService;

    @GetMapping("/viewCycleParameter")
    public String viewCycleParameter(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/api/cycleParameter/list")
    @ResponseBody
    public ResponseEntity<List<ArStatisticDateParamDto>> getList(@RequestParam(required = false) String aliasName) {
        return ResponseEntity.ok(service.getParamList(aliasName));
    }

    @GetMapping("/api/cycleParameter/detail")
    @ResponseBody
    public ResponseEntity<ArStatisticDateParamDto> getDetail(@RequestParam String paramNo) {
        ArStatisticDateParamDto dto = service.getParam(paramNo);
        return dto == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(dto);
    }

    @GetMapping("/api/cycleParameter/currentCompany")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> getCurrentCompany() {
        Map<String, Object> result = new HashMap<>();
        result.put("cpnyName", service.getCurrentCompanyName());
        return ResponseEntity.ok(result);
    }

    @PostMapping("/api/cycleParameter/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> save(@Valid @RequestBody ArStatisticDateParamSaveRequest request) {
        boolean isNew = request.getParamNo() == null || request.getParamNo().trim().isEmpty();
        Map<String, Object> result = new HashMap<>();
        try {
            boolean saved = service.saveParam(request);
            result.put("success", saved);
            if (saved) {
                result.put("messageKey", isNew ? "alert.message.add_success" : "alert.message.update_success");
            } else {
                result.put("messageKey", isNew ? "alert.message.info_exits" : "alert.message.info_conflict");
            }
        } catch (BaseException e) {
            result.put("success", false);
            result.put("messageKey", e.getErrorCode());
            result.put("message", e.getUserMessage());
        } catch (Exception e) {
            log.error("Failed to save cycle param paramNo={}", request.getParamNo(), e);
            result.put("success", false);
            result.put("messageKey", isNew ? "alert.message.add_fail" : "alert.message.update_fail");
        }
        return ResponseEntity.ok(result);
    }

    @PostMapping("/api/cycleParameter/delete")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> delete(@RequestParam String paramNo) {
        Map<String, Object> result = new HashMap<>();
        try {
            service.deleteParam(paramNo);
            result.put("success", true);
            result.put("messageKey", "alert.message.delete_success");
        } catch (Exception e) {
            log.error("Failed to delete cycle param paramNo={}", paramNo, e);
            result.put("success", false);
            result.put("messageKey", "alert.message.delete_fail");
        }
        return ResponseEntity.ok(result);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    @ResponseBody
    public ResponseEntity<Map<String, Object>> handleValidationException(MethodArgumentNotValidException e) {
        log.warn("Validation failed: {}", e.getMessage());
        Map<String, Object> response = new HashMap<>();
        response.put("success", false);
        response.put("messageKey", "alert.message.add_fail");
        response.put("message", e.getBindingResult().getFieldErrors().stream()
                .map(err -> err.getField() + ": " + err.getDefaultMessage())
                .reduce((a, b) -> a + "; " + b).orElse(""));
        return ResponseEntity.ok(response);
    }
}
