package com.ait.hrm.recruitManage.controller;

import com.ait.hrm.recruitManage.dto.HrEmpLookupDto;
import com.ait.hrm.recruitManage.dto.HrExperienceRowDto;
import com.ait.hrm.recruitManage.dto.HrExperienceSearchRequest;
import com.ait.hrm.recruitManage.dto.HrResumeInfoDto;
import com.ait.hrm.recruitManage.dto.HrResumeSaveRequest;
import com.ait.hrm.recruitManage.service.HrRecruitResumeService;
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
 * Port từ RecruitManageCtroller dự án cũ: viewRecruitIndex (Quy trình tuyển dụng),
 * viewResumeList (Tổng hợp quyết định), viewExperienceList (Tra cứu quyết định).
 * Các trang khác của module (viewRecruitList, viewRecruitBatchList, viewExperienceBatchList)
 * nằm ở HrRecruitManageController.
 */
@Controller
@RequestMapping("/hrm/recruitManage")
public class HrRecruitResumeController {

    private static final Logger log = LoggerFactory.getLogger(HrRecruitResumeController.class);

    @Autowired
    private HrRecruitResumeService service;

    @Autowired
    private AngularIndexService angularIndexService;

    // ── View (giữ URL menu cũ) ──

    @GetMapping("/viewRecruitIndex")
    public String viewRecruitIndex(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/viewResumeList")
    public String viewResumeList(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/viewExperienceList")
    public String viewExperienceList(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    // ── Tổng hợp quyết định ──

    @PostMapping("/api/resume/list")
    @ResponseBody
    public ResponseEntity<List<HrResumeInfoDto>> getResumeList(@RequestBody(required = false) HrResumeInfoDto filter) {
        return ResponseEntity.ok(service.getResumeList(filter));
    }

    @PostMapping("/api/resume/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> saveResume(@Valid @RequestBody HrResumeSaveRequest request) {
        return ResponseEntity.ok(service.saveResume(request));
    }

    @PostMapping("/api/resume/delete")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> deleteResume(@RequestParam("seq") String seq) {
        return ResponseEntity.ok(service.deleteResume(seq));
    }

    // ── Tra cứu quyết định ──

    @PostMapping("/api/experience/list")
    @ResponseBody
    public ResponseEntity<List<HrExperienceRowDto>> getExperienceList(
            @RequestBody(required = false) HrExperienceSearchRequest request) {
        return ResponseEntity.ok(service.getExperienceList(request));
    }

    @GetMapping("/api/experience/empLookup")
    @ResponseBody
    public ResponseEntity<List<HrEmpLookupDto>> lookupEmployees(
            @RequestParam(value = "keyword", required = false) String keyword,
            @RequestParam(value = "personId", required = false) String personId) {
        return ResponseEntity.ok(service.lookupEmployees(keyword, personId));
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
                .collect(Collectors.joining("; ")));
        response.put("errors", e.getBindingResult().getFieldErrors().stream()
                .map(err -> err.getField() + ": " + err.getDefaultMessage())
                .collect(Collectors.toList()));
        return ResponseEntity.badRequest().body(response);
    }
}
