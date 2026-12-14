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
import com.ait.ar.attendanceSettings.dto.ArStaItemSaveRequest;
import com.ait.ar.attendanceSettings.service.ArStaItemService;
import com.ait.exception.BaseException;
import com.ait.util.AngularIndexService;

/** Hạng mục tổng hợp - port từ SummaryItemCtroller#viewSummaryItem/add/update/deleteSummaryItemInfo (dự án cũ). */
@Controller
@RequestMapping("/ar/attendanceSettings")
public class ArStaItemController {

    private static final Logger log = LoggerFactory.getLogger(ArStaItemController.class);

    @Autowired
    private ArStaItemService service;

    @Autowired
    private AngularIndexService angularIndexService;

    @GetMapping("/viewSummaryItem")
    public String viewSummaryItem(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/api/staItem/list")
    @ResponseBody
    public ResponseEntity<List<ArStaItemDto>> getList(@RequestParam(required = false) String itemName) {
        return ResponseEntity.ok(service.getItemList(itemName));
    }

    @GetMapping("/api/staItem/detail")
    @ResponseBody
    public ResponseEntity<ArStaItemDto> getDetail(@RequestParam String itemNo) {
        ArStaItemDto dto = service.getItem(itemNo);
        return dto == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(dto);
    }

    @PostMapping("/api/staItem/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> save(@Valid @RequestBody ArStaItemSaveRequest request) {
        boolean isNew = request.getItemNo() == null || request.getItemNo().trim().isEmpty();
        Map<String, Object> result = new HashMap<>();
        try {
            boolean saved = service.saveItem(request);
            result.put("success", saved);
            if (saved) {
                result.put("messageKey", isNew ? "alert.message.add_success" : "alert.message.update_success");
            } else {
                result.put("messageKey", isNew ? "alert.message.ID_conflict" : "alert.message.info_conflict");
            }
        } catch (BaseException e) {
            result.put("success", false);
            result.put("messageKey", e.getErrorCode());
            result.put("message", e.getUserMessage());
        } catch (Exception e) {
            log.error("Failed to save summary item itemNo={}", request.getItemNo(), e);
            result.put("success", false);
            result.put("messageKey", isNew ? "alert.message.add_fail" : "alert.message.update_fail");
        }
        return ResponseEntity.ok(result);
    }

    @PostMapping("/api/staItem/delete")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> delete(@RequestParam String itemNo) {
        Map<String, Object> result = new HashMap<>();
        try {
            boolean deleted = service.deleteItem(itemNo);
            result.put("success", deleted);
            result.put("messageKey", deleted ? "alert.message.delete_success" : "alert.message.delete_info_use");
        } catch (Exception e) {
            log.error("Failed to delete summary item itemNo={}", itemNo, e);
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
