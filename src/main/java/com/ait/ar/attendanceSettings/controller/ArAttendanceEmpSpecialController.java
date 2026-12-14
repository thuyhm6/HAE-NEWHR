package com.ait.ar.attendanceSettings.controller;

import com.ait.ar.attendanceSettings.dto.ArAttendanceEmpSpecialDto;
import com.ait.ar.attendanceSettings.dto.ArAttendanceEmpSpecialSaveRequest;
import com.ait.ar.attendanceSettings.service.ArAttendanceEmpSpecialService;
import com.ait.exception.BusinessException;
import com.ait.sy.sys.dto.DataTablesResponse;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseBody;

import javax.servlet.http.HttpServletResponse;
import javax.validation.Valid;
import java.io.IOException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Quản lý phép thêm cho nhân viên (/ar/attendanceSettings/viewAttendanceEmpSpecial) - port từ
 * ArAttendanceEmpSpecialCtroller dự án cũ (view / saveAttendanceEmpSpecial / deleteAttendanceEmpSpecial).
 */
@Controller
@RequestMapping("/ar/attendanceSettings")
public class ArAttendanceEmpSpecialController {

    private static final Logger log = LoggerFactory.getLogger(ArAttendanceEmpSpecialController.class);

    @Autowired
    private ArAttendanceEmpSpecialService service;

    @Autowired
    private AngularIndexService angularIndexService;

    @GetMapping("/viewAttendanceEmpSpecial")
    public String viewAttendanceEmpSpecial(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/api/attendanceEmpSpecial/list")
    @ResponseBody
    public ResponseEntity<DataTablesResponse<ArAttendanceEmpSpecialDto>> getList(
            @RequestParam(required = false) String empId,
            @RequestParam(required = false) String localName,
            @RequestParam(required = false) String postGradeNo,
            @RequestParam(defaultValue = "1") int draw,
            @RequestParam(defaultValue = "0") int start,
            @RequestParam(defaultValue = "20") int length) {
        ArAttendanceEmpSpecialDto params = new ArAttendanceEmpSpecialDto();
        params.setSearchEmpId(empId);
        params.setSearchLocalName(localName);
        params.setSearchPostGradeNo(postGradeNo);
        params.setStart(Math.max(start, 0));
        params.setLength(length > 0 ? length : 20);
        return ResponseEntity.ok(service.getPageList(params, draw));
    }

    @GetMapping("/api/attendanceEmpSpecial/detail")
    @ResponseBody
    public ResponseEntity<ArAttendanceEmpSpecialDto> getDetail(@RequestParam String id) {
        ArAttendanceEmpSpecialDto dto = service.getById(id);
        return dto == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(dto);
    }

    @PostMapping("/api/attendanceEmpSpecial/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> save(@Valid @RequestBody ArAttendanceEmpSpecialSaveRequest request) {
        Map<String, Object> result = new HashMap<>();
        boolean isAdd = request.getId() == null || request.getId().trim().isEmpty();
        try {
            service.save(request);
            result.put("success", true);
            result.put("messageKey", isAdd ? "alert.message.add_success" : "alert.message.update_success");
        } catch (BusinessException e) {
            result.put("success", false);
            result.put("messageKey", e.getErrorCode());
            result.put("message", e.getUserMessage());
        } catch (Exception e) {
            log.error("Failed to save attendanceEmpSpecial, request={}", request, e);
            result.put("success", false);
            result.put("messageKey", isAdd ? "alert.message.add_fail" : "alert.message.update_fail");
            result.put("message", e.getMessage());
        }
        return ResponseEntity.ok(result);
    }

    /** body: { ids: ["..."] } */
    @PostMapping("/api/attendanceEmpSpecial/delete")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> delete(@RequestBody Map<String, List<String>> body) {
        Map<String, Object> result = new HashMap<>();
        List<String> ids = body == null ? null : body.get("ids");
        if (ids == null || ids.isEmpty()) {
            result.put("success", false);
            result.put("messageKey", "ar.attendanceEmpSpecial.alert.chooseDelete");
            return ResponseEntity.ok(result);
        }
        try {
            int deleted = service.delete(ids);
            result.put("success", true);
            result.put("deleted", deleted);
            result.put("messageKey", "alert.message.delete_success");
        } catch (Exception e) {
            log.error("Failed to delete attendanceEmpSpecial, ids={}", ids, e);
            result.put("success", false);
            result.put("messageKey", "alert.message.delete_fail");
            result.put("message", e.getMessage());
        }
        return ResponseEntity.ok(result);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    @ResponseBody
    public ResponseEntity<Map<String, Object>> handleValidationException(MethodArgumentNotValidException e) {
        log.warn("Validation failed: {}", e.getMessage());
        Map<String, Object> response = new HashMap<>();
        response.put("success", false);
        response.put("messageKey", "ar.attendanceEmpSpecial.alert.dateInvalid");
        response.put("message", e.getBindingResult().getFieldErrors().stream()
                .map(err -> err.getField() + ": " + err.getDefaultMessage())
                .collect(Collectors.joining("; ")));
        return ResponseEntity.badRequest().body(response);
    }
}
