package com.ait.ar.attendanceSettings.controller;

import com.ait.ar.attendanceSettings.dto.ArShiftSettingDto;
import com.ait.ar.attendanceSettings.dto.ArShiftSettingParamDto;
import com.ait.ar.attendanceSettings.dto.ArShiftSettingSaveRequest;
import com.ait.ar.attendanceSettings.service.ArShiftSettingService;
import com.ait.exception.BaseException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;

import javax.validation.Valid;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * API màn Ca làm việc (/ar/attendanceSettings/viewShift - view ở ArShiftController) - port từ
 * ShiftCtroller#viewShift/viewShiftParameter/addShiftInfo/updateShiftInfo/deleteShiftInfo.
 * Tách riêng khỏi /api/shift (đang được nhiều màn khác dùng làm combobox ca).
 */
@Controller
@RequestMapping("/ar/attendanceSettings")
public class ArShiftSettingController {

    private static final Logger log = LoggerFactory.getLogger(ArShiftSettingController.class);

    @Autowired
    private ArShiftSettingService service;

    @GetMapping("/api/shiftSetting/list")
    @ResponseBody
    public ResponseEntity<List<ArShiftSettingDto>> getList() {
        return ResponseEntity.ok(service.getShiftList());
    }

    @GetMapping("/api/shiftSetting/detail")
    @ResponseBody
    public ResponseEntity<ArShiftSettingDto> getDetail(@RequestParam String shiftNo) {
        ArShiftSettingDto dto = service.getShift(shiftNo);
        return dto == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(dto);
    }

    @GetMapping("/api/shiftSetting/params")
    @ResponseBody
    public ResponseEntity<List<ArShiftSettingParamDto>> getParams(@RequestParam String shiftNo) {
        return ResponseEntity.ok(service.getShiftParams(shiftNo));
    }

    @PostMapping("/api/shiftSetting/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> save(@Valid @RequestBody ArShiftSettingSaveRequest request) {
        boolean isNew = request.getShiftNo() == null || request.getShiftNo().trim().isEmpty();
        Map<String, Object> result = new HashMap<>();
        try {
            boolean saved = service.saveShift(request);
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
            log.error("Failed to save shift shiftNo={}", request.getShiftNo(), e);
            result.put("success", false);
            result.put("messageKey", isNew ? "alert.message.add_fail" : "alert.message.update_fail");
        }
        return ResponseEntity.ok(result);
    }

    @PostMapping("/api/shiftSetting/delete")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> delete(@RequestParam String shiftNo) {
        Map<String, Object> result = new HashMap<>();
        try {
            service.deleteShift(shiftNo);
            result.put("success", true);
            result.put("messageKey", "alert.message.delete_success");
        } catch (Exception e) {
            log.error("Failed to delete shift shiftNo={}", shiftNo, e);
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
