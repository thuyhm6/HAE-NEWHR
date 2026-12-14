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

import com.ait.ar.attendanceSettings.dto.ArFormulaCodeDto;
import com.ait.ar.attendanceSettings.dto.ArStaFormulaDto;
import com.ait.ar.attendanceSettings.dto.ArStaFormulaSaveRequest;
import com.ait.ar.attendanceSettings.dto.ArStaItemDto;
import com.ait.ar.attendanceSettings.service.ArStaFormulaService;
import com.ait.util.AngularIndexService;

/**
 * Công thức tổng hợp - port từ SummaryFormulaCtroller#viewSummaryFormula/viewFormulaList/add/update/
 * deleteSummaryFormulaInfo/ViewFormularTool (dự án cũ).
 */
@Controller
@RequestMapping("/ar/attendanceSettings")
public class ArStaFormulaController {

    private static final Logger log = LoggerFactory.getLogger(ArStaFormulaController.class);

    @Autowired
    private ArStaFormulaService service;

    @Autowired
    private AngularIndexService angularIndexService;

    @GetMapping("/viewSummaryFormula")
    public String viewSummaryFormula(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/api/staFormula/items")
    @ResponseBody
    public ResponseEntity<List<ArStaItemDto>> getItems() {
        return ResponseEntity.ok(service.getFormulaItems());
    }

    @GetMapping("/api/staFormula/list")
    @ResponseBody
    public ResponseEntity<List<ArStaFormulaDto>> getList(@RequestParam String itemNo) {
        return ResponseEntity.ok(service.getFormulaList(itemNo));
    }

    @GetMapping("/api/staFormula/detail")
    @ResponseBody
    public ResponseEntity<ArStaFormulaDto> getDetail(@RequestParam String formularNo) {
        ArStaFormulaDto dto = service.getFormula(formularNo);
        return dto == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(dto);
    }

    @GetMapping("/api/staFormula/tools/attItems")
    @ResponseBody
    public ResponseEntity<List<ArFormulaCodeDto>> getAttItems() {
        return ResponseEntity.ok(service.getAttItems());
    }

    @GetMapping("/api/staFormula/tools/basicInfos")
    @ResponseBody
    public ResponseEntity<List<ArFormulaCodeDto>> getBasicInfos() {
        return ResponseEntity.ok(service.getBasicInfos());
    }

    @GetMapping("/api/staFormula/codeNames")
    @ResponseBody
    public ResponseEntity<List<ArFormulaCodeDto>> getCodeNames() {
        return ResponseEntity.ok(service.getCodeNames());
    }

    @PostMapping("/api/staFormula/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> save(@Valid @RequestBody ArStaFormulaSaveRequest request) {
        boolean isNew = request.getFormularNo() == null || request.getFormularNo().trim().isEmpty();
        Map<String, Object> result = new HashMap<>();
        try {
            boolean saved = service.saveFormula(request);
            result.put("success", saved);
            if (saved) {
                result.put("messageKey", isNew ? "alert.message.add_success" : "alert.message.update_success");
            } else {
                result.put("messageKey", isNew ? "alert.message.add_fail" : "alert.message.update_fail");
            }
        } catch (Exception e) {
            log.error("Failed to save summary formula formularNo={}", request.getFormularNo(), e);
            result.put("success", false);
            result.put("messageKey", isNew ? "alert.message.add_fail" : "alert.message.update_fail");
        }
        return ResponseEntity.ok(result);
    }

    @PostMapping("/api/staFormula/delete")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> delete(@RequestParam String formularNo) {
        Map<String, Object> result = new HashMap<>();
        try {
            boolean deleted = service.deleteFormula(formularNo);
            result.put("success", deleted);
            result.put("messageKey", deleted ? "alert.message.delete_success" : "alert.message.delete_fail");
        } catch (Exception e) {
            log.error("Failed to delete summary formula formularNo={}", formularNo, e);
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
