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

import com.ait.ar.attendanceSettings.dto.ArStaItemDto;
import com.ait.ar.attendanceSettings.dto.ArStaItemParamDto;
import com.ait.ar.attendanceSettings.dto.ArStaItemParamSaveRequest;
import com.ait.ar.attendanceSettings.service.ArStaItemParamService;
import com.ait.util.AngularIndexService;

/**
 * Thông số hạng mục tổng hợp - port từ SummaryItemCtroller#viewSummaryParamItem, add/update/delete
 * SummaryParamItemInfo, updateSummaryParamItemOrder (dự án cũ).
 */
@Controller
@RequestMapping("/ar/attendanceSettings")
public class ArStaItemParamController {

    private static final Logger log = LoggerFactory.getLogger(ArStaItemParamController.class);

    @Autowired
    private ArStaItemParamService service;

    @Autowired
    private AngularIndexService angularIndexService;

    @GetMapping("/viewSummaryParamItem")
    public String viewSummaryParamItem(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/api/staItemParam/list")
    @ResponseBody
    public ResponseEntity<List<ArStaItemParamDto>> getList(@RequestParam(required = false) String itemName) {
        return ResponseEntity.ok(service.getParamList(itemName));
    }

    @GetMapping("/api/staItemParam/detail")
    @ResponseBody
    public ResponseEntity<ArStaItemParamDto> getDetail(@RequestParam String paramNo) {
        ArStaItemParamDto dto = service.getParam(paramNo);
        return dto == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(dto);
    }

    @GetMapping("/api/staItemParam/availableItems")
    @ResponseBody
    public ResponseEntity<List<ArStaItemDto>> getAvailableItems() {
        return ResponseEntity.ok(service.getAvailableItems());
    }

    @PostMapping("/api/staItemParam/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> save(@Valid @RequestBody ArStaItemParamSaveRequest request) {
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
        } catch (Exception e) {
            log.error("Failed to save summary param paramNo={}", request.getParamNo(), e);
            result.put("success", false);
            result.put("messageKey", isNew ? "alert.message.add_fail" : "alert.message.update_fail");
        }
        return ResponseEntity.ok(result);
    }

    @PostMapping("/api/staItemParam/delete")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> delete(@RequestParam String paramNo) {
        Map<String, Object> result = new HashMap<>();
        try {
            boolean deleted = service.deleteParam(paramNo);
            result.put("success", deleted);
            result.put("messageKey", deleted ? "alert.message.delete_success" : "alert.message.delete_info_use");
        } catch (Exception e) {
            log.error("Failed to delete summary param paramNo={}", paramNo, e);
            result.put("success", false);
            result.put("messageKey", "alert.message.delete_fail");
        }
        return ResponseEntity.ok(result);
    }

    @PostMapping("/api/staItemParam/swapOrder")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> swapOrder(@RequestParam String paramNo, @RequestParam String otherParamNo) {
        Map<String, Object> result = new HashMap<>();
        try {
            boolean ok = service.swapOrder(paramNo, otherParamNo);
            result.put("success", ok);
            result.put("messageKey", ok ? "ar.alert.message.viewsummaryitem.rerow"
                    : "ar.alert.message.viewsummaryitem.rerowfail");
        } catch (Exception e) {
            log.error("Failed to swap summary param order {} <-> {}", paramNo, otherParamNo, e);
            result.put("success", false);
            result.put("messageKey", "ar.alert.message.viewsummaryitem.rerowfail");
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
