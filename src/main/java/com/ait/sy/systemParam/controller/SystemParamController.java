package com.ait.sy.systemParam.controller;

import java.io.IOException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import javax.servlet.http.HttpServletResponse;
import javax.validation.Valid;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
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

import com.ait.exception.BusinessException;
import com.ait.exception.ValidationException;
import com.ait.sy.systemParam.dto.ConnectionTestRequest;
import com.ait.sy.systemParam.dto.SystemParamDto;
import com.ait.sy.systemParam.dto.SystemParamSaveRequest;
import com.ait.sy.systemParam.service.SystemParamService;
import com.ait.util.AngularIndexService;

/**
 * /sys/essParam/viewEssParamList - Quản lý tham số hệ thống (giữ URL menu cũ của EssParamCtroller#viewEssParamList).
 * Theo yêu cầu mới: lưu tham số đồng bộ Cleverse, phê duyệt, mail, đọc dữ liệu quẹt thẻ, nhật ký thao tác vào
 * SY_SYSTEM_PARAM; SystemParamEnvironmentPostProcessor nạp lại khi khởi động hệ thống.
 */
@Controller
@RequestMapping("/sys/essParam")
public class SystemParamController {

    private static final Logger log = LoggerFactory.getLogger(SystemParamController.class);

    @Autowired
    private SystemParamService service;

    @Autowired
    private AngularIndexService angularIndexService;

    @GetMapping("/viewEssParamList")
    public String viewEssParamList(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/api/systemParam/list")
    @ResponseBody
    public ResponseEntity<?> list(@RequestParam(required = false) String paramGroup) {
        try {
            List<SystemParamDto> list = service.getSystemParamList(paramGroup);
            return ResponseEntity.ok(list);
        } catch (BusinessException e) {
            Map<String, Object> body = new HashMap<>();
            body.put("success", false);
            body.put("messageKey", e.getErrorCode());
            body.put("message", e.getUserMessage());
            return ResponseEntity.internalServerError().body(body);
        }
    }

    @PostMapping("/api/systemParam/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> save(@Valid @RequestBody SystemParamSaveRequest request) {
        Map<String, Object> result = new HashMap<>();
        try {
            int n = service.saveSystemParams(request);
            result.put("success", true);
            result.put("count", n);
            result.put("messageKey", "syp.msg.saveSuccess");
            result.put("message", "Đã lưu. Tham số được áp dụng sau khi khởi động lại hệ thống.");
            return ResponseEntity.ok(result);
        } catch (ValidationException e) {
            result.put("success", false);
            result.put("messageKey", e.getErrorCode());
            result.put("message", e.getUserMessage());
            return ResponseEntity.badRequest().body(result);
        } catch (BusinessException e) {
            result.put("success", false);
            result.put("messageKey", "alert.message.update_fail");
            result.put("message", e.getUserMessage());
            return ResponseEntity.internalServerError().body(result);
        }
    }

    @PostMapping("/api/systemParam/testCard")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> testCard(@Valid @RequestBody ConnectionTestRequest request) {
        return ResponseEntity.ok(service.testCardConnection(request));
    }

    @PostMapping("/api/systemParam/testUrl")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> testUrl(@Valid @RequestBody ConnectionTestRequest request) {
        return ResponseEntity.ok(service.testUrl(request));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    @ResponseBody
    public ResponseEntity<Map<String, Object>> handleValidation(MethodArgumentNotValidException ex) {
        List<String> errors = ex.getBindingResult().getFieldErrors().stream()
                .map(err -> err.getField() + ": " + err.getDefaultMessage())
                .collect(Collectors.toList());
        log.warn("SystemParamController dữ liệu không hợp lệ: {}", errors);
        Map<String, Object> response = new HashMap<>();
        response.put("success", false);
        response.put("messageKey", "alert.message.update_fail");
        response.put("message", String.join("\n", errors));
        response.put("errors", errors);
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
    }
}
