package com.ait.hrm.contract.controller;

import com.ait.exception.ValidationException;
import com.ait.hrm.contract.dto.HrContractInfoRowDto;
import com.ait.hrm.contract.dto.HrContractInfoSearchDto;
import com.ait.hrm.contract.dto.HrContractSignRequest;
import com.ait.hrm.contract.service.HrContractInfoService;
import com.ait.util.AngularIndexService;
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
import org.springframework.web.bind.annotation.ResponseBody;

import javax.servlet.http.HttpServletResponse;
import javax.validation.Valid;
import java.io.IOException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * API các màn hình hợp đồng port từ ContractInfoCtroller (dự án cũ):
 * <ul>
 *   <li>/hrm/contractInfo/viewNOContractInfo - Ký kết hợp đồng (view ở HrContractController)</li>
 *   <li>/hrm/contractInfo/viewExpiredContract - Gia hạn hợp đồng (view ở HrContractController)</li>
 *   <li>/hrm/contractInfo/viewContractChangeList - Thay đổi hợp đồng</li>
 *   <li>/hrm/contractInfo/viewContractInfoForSearch - Tra cứu hợp đồng (view ở HrContractController)</li>
 * </ul>
 */
@Controller
@RequestMapping("/hrm/contractInfo")
public class HrContractInfoController {

    private static final Logger log = LoggerFactory.getLogger(HrContractInfoController.class);

    @Autowired
    private HrContractInfoService service;

    @Autowired
    private AngularIndexService angularIndexService;

    /** Thay đổi hợp đồng - giữ URL menu cũ. */
    @GetMapping("/viewContractChangeList")
    public String viewContractChangeList(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    // ── Danh sách ──────────────────────────────────────────────────────────

    @GetMapping("/api/contractInfo/noContract/list")
    @ResponseBody
    public ResponseEntity<List<HrContractInfoRowDto>> getNoContractList(HrContractInfoSearchDto params) {
        return ResponseEntity.ok(service.getNoContractList(params));
    }

    @GetMapping("/api/contractInfo/renew/list")
    @ResponseBody
    public ResponseEntity<List<HrContractInfoRowDto>> getRenewContractList(HrContractInfoSearchDto params) {
        return ResponseEntity.ok(service.getRenewContractList(params));
    }

    @GetMapping("/api/contractInfo/change/list")
    @ResponseBody
    public ResponseEntity<List<HrContractInfoRowDto>> getContractChangeList(HrContractInfoSearchDto params) {
        return ResponseEntity.ok(service.getContractChangeList(params));
    }

    @GetMapping("/api/contractInfo/search/list")
    @ResponseBody
    public ResponseEntity<List<HrContractInfoRowDto>> getContractSearchList(HrContractInfoSearchDto params) {
        return ResponseEntity.ok(service.getContractSearchList(params));
    }

    // ── Ký kết ─────────────────────────────────────────────────────────────

    /** Port từ /hrm/contractInfo/insertContract. */
    @PostMapping("/api/contractInfo/noContract/sign")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> signNew(@Valid @RequestBody HrContractSignRequest request) {
        return execute("signNew", () -> service.signNewContracts(request));
    }

    /** Port từ /hrm/contractInfo/updateRenewContractByInsertInfo. */
    @PostMapping("/api/contractInfo/renew/sign")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> renew(@Valid @RequestBody HrContractSignRequest request) {
        return execute("renew", () -> service.renewContracts(request));
    }

    /** Port từ /hrm/contractInfo/updateContractInfo. */
    @PostMapping("/api/contractInfo/change/sign")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> change(@Valid @RequestBody HrContractSignRequest request) {
        return execute("change", () -> service.changeContracts(request));
    }

    @FunctionalInterface
    private interface SaveAction {
        int run() throws ValidationException;
    }

    private ResponseEntity<Map<String, Object>> execute(String action, SaveAction saveAction) {
        Map<String, Object> result = new HashMap<>();
        try {
            int count = saveAction.run();
            result.put("success", true);
            result.put("count", count);
            result.put("messageKey", "alert.message.add_success");
        } catch (ValidationException e) {
            log.warn("Contract {} rejected: {} - {}", action, e.getErrorCode(), e.getUserMessage());
            result.put("success", false);
            result.put("messageKey", e.getErrorCode());
            result.put("message", e.getUserMessage());
        } catch (Exception e) {
            log.error("Failed to {} contracts", action, e);
            result.put("success", false);
            result.put("messageKey", "alert.message.add_fail");
            result.put("message", "Lỗi hệ thống khi lưu hợp đồng.");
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
        response.put("errors", e.getBindingResult().getFieldErrors().stream()
                .map(err -> err.getField() + ": " + err.getDefaultMessage())
                .toArray());
        return ResponseEntity.ok(response);
    }
}
