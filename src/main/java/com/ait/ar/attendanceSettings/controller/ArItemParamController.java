package com.ait.ar.attendanceSettings.controller;

import com.ait.ar.attendanceSettings.dto.ArApplyTypeDto;
import com.ait.ar.attendanceSettings.dto.ArItemParamDto;
import com.ait.ar.attendanceSettings.dto.ArItemParamSaveRequest;
import com.ait.ar.attendanceSettings.service.ArItemParamService;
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
 * Tham số hạng mục chấm công - port từ ItemsCtroller dự án cũ:
 * - /viewItemParamList (getItemParamList_cpny, addItemParamInfo, updateItemParameterInfo)
 * - /viewItemParameter (cây hạng mục + viewItemParameterList, add/update/deleteItemParameterInfo)
 */
@Controller
@RequestMapping("/ar/attendanceSettings")
public class ArItemParamController {

    private static final Logger log = LoggerFactory.getLogger(ArItemParamController.class);

    @Autowired
    private ArItemParamService service;

    @Autowired
    private AngularIndexService angularIndexService;

    /** URL menu cũ (SY_MENU) là /viewItemParamList; giữ /viewArItemParamList để tương thích. */
    @GetMapping({ "/viewItemParamList", "/viewArItemParamList" })
    public String viewItemParamList(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/viewItemParameter")
    public String viewItemParameter(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/api/arItemParam/list")
    @ResponseBody
    public ResponseEntity<List<ArItemParamDto>> getList(@RequestParam(required = false) String itemName) {
        return ResponseEntity.ok(service.getParamList(itemName));
    }

    @GetMapping("/api/arItemParam/listByItem")
    @ResponseBody
    public ResponseEntity<List<ArItemParamDto>> getListByItem(@RequestParam String itemNo) {
        return ResponseEntity.ok(service.getParamListByItem(itemNo));
    }

    @GetMapping("/api/arItemParam/detail")
    @ResponseBody
    public ResponseEntity<ArItemParamDto> getDetail(@RequestParam String arParamNo) {
        ArItemParamDto dto = service.getParam(arParamNo);
        return dto == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(dto);
    }

    @GetMapping("/api/arItemParam/applyTypes")
    @ResponseBody
    public ResponseEntity<List<ArApplyTypeDto>> getApplyTypes() {
        return ResponseEntity.ok(service.getApplyTypes());
    }

    @PostMapping("/api/arItemParam/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> save(@Valid @RequestBody ArItemParamSaveRequest request) {
        boolean isNew = request.getArParamNo() == null || request.getArParamNo().trim().isEmpty();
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
            log.error("Failed to save item param arParamNo={}", request.getArParamNo(), e);
            result.put("success", false);
            result.put("messageKey", isNew ? "alert.message.add_fail" : "alert.message.update_fail");
        }
        return ResponseEntity.ok(result);
    }

    @PostMapping("/api/arItemParam/delete")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> delete(@RequestParam String arParamNo) {
        Map<String, Object> result = new HashMap<>();
        try {
            service.deleteParam(arParamNo);
            result.put("success", true);
            result.put("messageKey", "alert.message.delete_success");
        } catch (Exception e) {
            log.error("Failed to delete item param arParamNo={}", arParamNo, e);
            result.put("success", false);
            result.put("messageKey", "alert.message.delete_fail");
        }
        return ResponseEntity.ok(result);
    }

    /** Combobox hạng mục cho màn tra cứu chấm công (attendance-search). */
    @GetMapping("/api/arItemParam/options")
    @ResponseBody
    public ResponseEntity<List<ArItemParamDto>> getArItemOptions(
            @RequestParam(name = "type", required = false, defaultValue = "attendance") String type) {
        return ResponseEntity.ok(service.getArItemOptions(type));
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
