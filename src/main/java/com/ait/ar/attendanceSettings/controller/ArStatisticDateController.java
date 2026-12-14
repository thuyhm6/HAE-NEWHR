package com.ait.ar.attendanceSettings.controller;

import com.ait.ar.attendanceSettings.dto.ArStatisticDateDto;
import com.ait.ar.attendanceSettings.dto.ArStatisticDateSaveRequest;
import com.ait.ar.attendanceSettings.service.ArStatisticDateService;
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
 * Khoảng thời gian chấm công (/ar/attendanceSettings/viewCycle) - port từ
 * CycleCtroller#viewCycle/addCycleInfo/updateCycleInfo/deleteCycleInfo dự án cũ.
 */
@Controller
@RequestMapping("/ar/attendanceSettings")
public class ArStatisticDateController {

    private static final Logger log = LoggerFactory.getLogger(ArStatisticDateController.class);

    @Autowired
    private ArStatisticDateService service;

    @Autowired
    private AngularIndexService angularIndexService;

    @GetMapping("/viewCycle")
    public String viewCycle(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/api/cycle/list")
    @ResponseBody
    public ResponseEntity<List<ArStatisticDateDto>> getList(@RequestParam(required = false) String statName) {
        return ResponseEntity.ok(service.getCycleList(statName));
    }

    @GetMapping("/api/cycle/detail")
    @ResponseBody
    public ResponseEntity<ArStatisticDateDto> getDetail(@RequestParam String statNo) {
        ArStatisticDateDto dto = service.getCycle(statNo);
        return dto == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(dto);
    }

    @PostMapping("/api/cycle/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> save(@Valid @RequestBody ArStatisticDateSaveRequest request) {
        boolean isNew = request.getStatNo() == null || request.getStatNo().trim().isEmpty();
        Map<String, Object> result = new HashMap<>();
        try {
            service.saveCycle(request);
            result.put("success", true);
            result.put("messageKey", isNew ? "alert.message.add_success" : "alert.message.update_success");
        } catch (BaseException e) {
            result.put("success", false);
            result.put("messageKey", isNew ? "alert.message.add_fail" : "alert.message.update_fail");
            result.put("message", e.getUserMessage());
        } catch (Exception e) {
            log.error("Failed to save cycle statNo={}", request.getStatNo(), e);
            result.put("success", false);
            result.put("messageKey", isNew ? "alert.message.add_fail" : "alert.message.update_fail");
        }
        return ResponseEntity.ok(result);
    }

    @PostMapping("/api/cycle/delete")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> delete(@RequestParam String statNo) {
        Map<String, Object> result = new HashMap<>();
        try {
            boolean deleted = service.deleteCycle(statNo);
            result.put("success", deleted);
            result.put("messageKey", deleted ? "alert.message.delete_success" : "alert.message.delete_info_use");
        } catch (Exception e) {
            log.error("Failed to delete cycle statNo={}", statNo, e);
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
