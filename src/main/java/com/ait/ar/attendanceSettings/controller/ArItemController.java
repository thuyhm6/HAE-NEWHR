package com.ait.ar.attendanceSettings.controller;

import com.ait.ar.attendanceSettings.dto.ArItemDto;
import com.ait.ar.attendanceSettings.dto.ArItemSaveRequest;
import com.ait.ar.attendanceSettings.service.ArItemService;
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
 * Hạng mục chấm công (/ar/attendanceSettings/viewItem) - port từ
 * ItemsCtroller#viewItem/addItemInfo/updateItemInfo/deleteItem dự án cũ.
 */
@Controller
@RequestMapping("/ar/attendanceSettings")
public class ArItemController {

    private static final Logger log = LoggerFactory.getLogger(ArItemController.class);

    @Autowired
    private ArItemService service;

    @Autowired
    private AngularIndexService angularIndexService;

    /** URL menu cũ (SY_MENU) là /viewItem; giữ /viewArItem để tương thích link đã dùng. */
    @GetMapping({ "/viewItem", "/viewArItem" })
    public String viewItem(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/api/arItem/list")
    @ResponseBody
    public ResponseEntity<List<ArItemDto>> getList(@RequestParam(required = false) String itemName) {
        return ResponseEntity.ok(service.getItemList(itemName));
    }

    @GetMapping("/api/arItem/detail")
    @ResponseBody
    public ResponseEntity<ArItemDto> getDetail(@RequestParam String itemNo) {
        ArItemDto dto = service.getItem(itemNo);
        return dto == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(dto);
    }

    @PostMapping("/api/arItem/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> save(@Valid @RequestBody ArItemSaveRequest request) {
        boolean isNew = request.getItemNo() == null || request.getItemNo().trim().isEmpty();
        Map<String, Object> result = new HashMap<>();
        try {
            boolean saved = service.saveItem(request);
            result.put("success", saved);
            if (saved) {
                result.put("messageKey", isNew ? "alert.message.add_success" : "alert.message.update_success");
            } else {
                result.put("messageKey", isNew ? "alert.message.ID_conflict" : "alert.message.ID_update_conflict");
            }
        } catch (BaseException e) {
            result.put("success", false);
            result.put("messageKey", isNew ? "alert.message.add_fail" : "alert.message.update_fail");
            result.put("message", e.getUserMessage());
        } catch (Exception e) {
            log.error("Failed to save item itemNo={}", request.getItemNo(), e);
            result.put("success", false);
            result.put("messageKey", isNew ? "alert.message.add_fail" : "alert.message.update_fail");
        }
        return ResponseEntity.ok(result);
    }

    @PostMapping("/api/arItem/delete")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> delete(@RequestParam String itemNo) {
        Map<String, Object> result = new HashMap<>();
        try {
            boolean deleted = service.deleteItem(itemNo);
            result.put("success", deleted);
            result.put("messageKey", deleted ? "alert.message.delete_success" : "alert.message.delete_info_use");
        } catch (Exception e) {
            log.error("Failed to delete item itemNo={}", itemNo, e);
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
