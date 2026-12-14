package com.ait.hrm.recruit.controller;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import javax.servlet.http.HttpServletResponse;
import javax.validation.Valid;

import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseBody;
import org.springframework.web.multipart.MultipartFile;

import com.ait.exception.BusinessException;
import com.ait.exception.ValidationException;
import com.ait.hrm.recruit.dto.RecApprovalRequest;
import com.ait.hrm.recruit.dto.RecEmployeeDto;
import com.ait.hrm.recruit.dto.RecEmployeeSaveRequest;
import com.ait.hrm.recruit.dto.RecInterviewerDto;
import com.ait.hrm.recruit.dto.RecScheduleSaveRequest;
import com.ait.hrm.recruit.dto.RecSearchRequest;
import com.ait.hrm.recruit.service.HrRecruitService;
import com.ait.util.AngularIndexService;

/**
 * Tuyển dụng /hrm/recruit/* - port AddRecPageHubCtroller, ResumeSelectionCtroller, ResumeSearchCtroller,
 * InterviewScheduleCtroller, InterviewProcessCtroller, RecHrConfirmCtroller (dự án cũ):
 * <ul>
 *   <li>/hrm/recruit/addRecPageHub - nhập hồ sơ ứng viên</li>
 *   <li>/hrm/recruit/resumeSelection - chọn hồ sơ (sắp xếp phỏng vấn / lưu trữ)</li>
 *   <li>/hrm/recruit/resumeSearch - tra cứu hồ sơ</li>
 *   <li>/hrm/recruit/interviewSchedule - lịch phỏng vấn + người phỏng vấn</li>
 *   <li>/hrm/recruit/interviewProcess - người phỏng vấn cho điểm / duyệt</li>
 *   <li>/hrm/recruit/recHrConfirm - nhân sự xác nhận (tạo hồ sơ nhân viên tuyển dụng)</li>
 * </ul>
 */
@Controller
@RequestMapping("/hrm/recruit")
public class HrRecruitController {

    private static final Logger log = LoggerFactory.getLogger(HrRecruitController.class);

    @Autowired
    private HrRecruitService service;

    @Autowired
    private AngularIndexService angularIndexService;

    // ===================== View (giữ URL menu cũ) =====================

    @GetMapping("/addRecPageHub")
    public String viewAddRecPageHub(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/resumeSelection")
    public String viewResumeSelection(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/resumeSearch")
    public String viewResumeSearch(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/interviewSchedule")
    public String viewInterviewSchedule(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/interviewProcess")
    public String viewInterviewProcess(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/recHrConfirm")
    public String viewRecHrConfirm(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    // ===================== Hồ sơ ứng viên (addRecPageHub) =====================

    @GetMapping("/api/recPage/list")
    @ResponseBody
    public ResponseEntity<List<RecEmployeeDto>> getRecPageList(@ModelAttribute RecSearchRequest req) {
        return ResponseEntity.ok(service.getRecPageList(req));
    }

    @GetMapping("/api/recPage/detail")
    @ResponseBody
    public ResponseEntity<?> getRecPageInfo(@RequestParam("recEmployeeNo") String recEmployeeNo) {
        try {
            return ResponseEntity.ok(service.getRecPageInfo(recEmployeeNo));
        } catch (BusinessException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(fail(e.getErrorCode(), e.getUserMessage()));
        }
    }

    @PostMapping("/api/recPage/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> saveRecPage(@Valid @RequestBody RecEmployeeSaveRequest req) {
        try {
            String no = service.saveRecEmployee(req);
            Map<String, Object> result = ok("ar.alert.message.addempshift.success");
            result.put("recEmployeeNo", no);
            return ResponseEntity.ok(result);
        } catch (ValidationException e) {
            return ResponseEntity.badRequest().body(fail(e.getErrorCode(), e.getUserMessage()));
        } catch (Exception e) {
            log.error("Lỗi lưu hồ sơ ứng viên", e);
            return ResponseEntity.ok(fail("alert.message.add_fail", e.getMessage()));
        }
    }

    @PostMapping("/api/recPage/delete")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> deleteRecPage(@RequestParam("recEmployeeNo") String recEmployeeNo) {
        try {
            service.deleteRecEmployee(recEmployeeNo);
            return ResponseEntity.ok(ok("alert.message.delete_success"));
        } catch (ValidationException e) {
            return ResponseEntity.badRequest().body(fail(e.getErrorCode(), e.getUserMessage()));
        } catch (Exception e) {
            log.error("Lỗi xóa hồ sơ ứng viên {}", recEmployeeNo, e);
            return ResponseEntity.ok(fail("alert.message.delete_fail", e.getMessage()));
        }
    }

    /** Upload file CV cho form (thay /hrm/recruit/uploadBatchRec bản cũ). */
    @PostMapping("/api/recPage/file/upload")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> uploadCvFile(@RequestParam("file") MultipartFile file) {
        try {
            Map<String, Object> result = ok("alert.message.save_success");
            result.putAll(service.uploadCvFile(file));
            return ResponseEntity.ok(result);
        } catch (ValidationException e) {
            return ResponseEntity.badRequest().body(fail(e.getErrorCode(), e.getUserMessage()));
        } catch (Exception e) {
            log.error("Lỗi upload file CV", e);
            return ResponseEntity.ok(fail("alert.message.add_fail", e.getMessage()));
        }
    }

    /** Upload CV hàng loạt: tên file = số CMND (nút "Upload CV" bản cũ). */
    @PostMapping("/api/recPage/file/uploadBatch")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> uploadCvBatch(@RequestParam("files") List<MultipartFile> files) {
        try {
            Map<String, Object> result = ok("alert.message.save_success");
            result.putAll(service.uploadCvBatch(files));
            return ResponseEntity.ok(result);
        } catch (ValidationException e) {
            return ResponseEntity.badRequest().body(fail(e.getErrorCode(), e.getUserMessage()));
        } catch (Exception e) {
            log.error("Lỗi upload CV hàng loạt", e);
            return ResponseEntity.ok(fail("alert.message.add_fail", e.getMessage()));
        }
    }

    /** Tải file CV của hồ sơ (thay /ess/infoApplyLeave/downloadFile bản cũ). */
    @GetMapping("/api/recPage/file/download")
    public ResponseEntity<Resource> downloadCvFile(@RequestParam("recEmployeeNo") String recEmployeeNo) {
        try {
            Path path = service.resolveCvFile(recEmployeeNo);
            String fileName = service.getRecPageInfo(recEmployeeNo).getFileName();
            if (fileName == null || fileName.trim().isEmpty()) {
                fileName = path.getFileName().toString();
            }
            String encoded = URLEncoder.encode(fileName, StandardCharsets.UTF_8.name()).replace("+", "%20");
            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename*=UTF-8''" + encoded)
                    .contentType(MediaType.APPLICATION_OCTET_STREAM)
                    .body(new FileSystemResource(path));
        } catch (BusinessException e) {
            return ResponseEntity.notFound().build();
        } catch (Exception e) {
            log.error("Lỗi tải file CV recEmployeeNo={}", recEmployeeNo, e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    /** File mẫu import (.xlsx) - thay /pa/excelExport/downloadExcelAddRecTemplate?file=AddBatch_RecPage. */
    @GetMapping("/api/recPage/template")
    public ResponseEntity<byte[]> downloadTemplate() {
        try (XSSFWorkbook wb = service.buildImportTemplate(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            wb.write(out);
            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=AddBatch_RecPage.xlsx")
                    .contentType(MediaType.parseMediaType(
                            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                    .body(out.toByteArray());
        } catch (Exception e) {
            log.error("Lỗi tạo file mẫu import hồ sơ ứng viên", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    /** Import Excel hồ sơ ứng viên - thay /pa/excelImport/importExcelData?importFunName=/importRecPageTemp. */
    @PostMapping("/api/recPage/import")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> importRecPage(@RequestParam("file") MultipartFile file) {
        try {
            int count = service.importRecEmployees(file);
            Map<String, Object> result = ok("ar.alert.message.addempshift.success");
            result.put("count", count);
            return ResponseEntity.ok(result);
        } catch (BusinessException e) {
            return ResponseEntity.badRequest().body(fail(e.getErrorCode(), e.getUserMessage()));
        } catch (Exception e) {
            log.error("Lỗi import hồ sơ ứng viên", e);
            return ResponseEntity.ok(fail("ar.alert.message.excelimport.importfail", e.getMessage()));
        }
    }

    // ===================== Chọn / tra cứu hồ sơ =====================

    @GetMapping("/api/resumeSelection/list")
    @ResponseBody
    public ResponseEntity<List<RecEmployeeDto>> getResumeSelectionList(@ModelAttribute RecSearchRequest req) {
        return ResponseEntity.ok(service.getResumeSelectionList(req));
    }

    /** recType: 1 = sắp xếp phỏng vấn, 2 = lưu trữ (ResumeSelectionCtroller#updateResume bản cũ). */
    @PostMapping("/api/resumeSelection/updateType")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> updateResumeType(@RequestParam("recType") String recType,
                                                                @RequestBody List<String> recEmployeeNos) {
        if (recEmployeeNos == null || recEmployeeNos.isEmpty()) {
            return ResponseEntity.badRequest().body(fail("hrm.empinfo.NOTSAVE_DATA", "Không có dữ liệu cần lưu"));
        }
        try {
            Map<String, Object> result = ok("alert.message.add_success");
            result.put("count", service.updateRecType(recEmployeeNos, recType));
            return ResponseEntity.ok(result);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(fail("alert.message.add_fail", e.getMessage()));
        } catch (Exception e) {
            log.error("Lỗi cập nhật trạng thái hồ sơ", e);
            return ResponseEntity.ok(fail("alert.message.add_fail", e.getMessage()));
        }
    }

    @GetMapping("/api/resumeSearch/list")
    @ResponseBody
    public ResponseEntity<List<RecEmployeeDto>> getResumeSearchList(@ModelAttribute RecSearchRequest req) {
        return ResponseEntity.ok(service.getResumeSearchList(req));
    }

    // ===================== Lịch phỏng vấn =====================

    @GetMapping("/api/interviewSchedule/list")
    @ResponseBody
    public ResponseEntity<List<RecEmployeeDto>> getInterviewScheduleList(@ModelAttribute RecSearchRequest req) {
        return ResponseEntity.ok(service.getInterviewScheduleList(req));
    }

    @GetMapping("/api/interviewSchedule/interviewers")
    @ResponseBody
    public ResponseEntity<List<RecInterviewerDto>> searchInterviewer(@RequestParam(required = false) String keyword) {
        return ResponseEntity.ok(service.searchInterviewer(keyword));
    }

    @PostMapping("/api/interviewSchedule/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> saveInterviewSchedule(@Valid @RequestBody RecScheduleSaveRequest req) {
        try {
            Map<String, Object> result = ok("ar.alert.message.addempshift.success");
            result.put("count", service.saveInterviewSchedule(req));
            return ResponseEntity.ok(result);
        } catch (ValidationException e) {
            return ResponseEntity.badRequest().body(fail(e.getErrorCode(), e.getUserMessage()));
        } catch (Exception e) {
            log.error("Lỗi lưu lịch phỏng vấn", e);
            return ResponseEntity.ok(fail("alert.message.add_fail", e.getMessage()));
        }
    }

    // ===================== Duyệt phỏng vấn =====================

    @GetMapping("/api/interviewProcess/list")
    @ResponseBody
    public ResponseEntity<List<RecEmployeeDto>> getInterviewProcessList(@ModelAttribute RecSearchRequest req) {
        return ResponseEntity.ok(service.getInterviewProcessList(req));
    }

    /** Chi tiết ý kiến các người phỏng vấn (viewInterviewAffirmList.jsp bản cũ). */
    @GetMapping("/api/interview/affirmList")
    @ResponseBody
    public ResponseEntity<List<RecInterviewerDto>> getInterviewAffirmList(
            @RequestParam("recInterviewNo") String recInterviewNo) {
        return ResponseEntity.ok(service.getInterviewAffirmList(recInterviewNo));
    }

    @PostMapping("/api/interviewProcess/approve")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> approveInterview(@Valid @RequestBody RecApprovalRequest req) {
        try {
            Map<String, Object> result = ok("ar.alert.message.addempshift.success");
            result.put("count", service.approveInterview(req));
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            log.error("Lỗi duyệt phỏng vấn", e);
            return ResponseEntity.ok(fail("alert.message.add_fail", e.getMessage()));
        }
    }

    // ===================== Nhân sự xác nhận =====================

    @GetMapping("/api/recHrConfirm/list")
    @ResponseBody
    public ResponseEntity<List<RecEmployeeDto>> getHrConfirmList(@ModelAttribute RecSearchRequest req) {
        return ResponseEntity.ok(service.getHrConfirmList(req));
    }

    @PostMapping("/api/recHrConfirm/confirm")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> confirmHr(@Valid @RequestBody RecApprovalRequest req) {
        try {
            Map<String, Object> result = ok("ar.alert.message.addempshift.success");
            result.put("count", service.confirmHr(req));
            return ResponseEntity.ok(result);
        } catch (BusinessException e) {
            return ResponseEntity.badRequest().body(fail(e.getErrorCode(), e.getUserMessage()));
        } catch (Exception e) {
            log.error("Lỗi nhân sự xác nhận", e);
            return ResponseEntity.ok(fail("alert.message.add_fail", e.getMessage()));
        }
    }

    // ===================== Hỗ trợ =====================

    @ExceptionHandler(MethodArgumentNotValidException.class)
    @ResponseBody
    public ResponseEntity<Map<String, Object>> handleValidationException(MethodArgumentNotValidException e) {
        log.warn("Dữ liệu không hợp lệ: {}", e.getMessage());
        List<String> errors = e.getBindingResult().getFieldErrors().stream()
                .map(err -> err.getField() + ": " + err.getDefaultMessage())
                .collect(Collectors.toList());
        Map<String, Object> response = fail("alert.message.add_fail", String.join("; ", errors));
        response.put("errors", errors);
        return ResponseEntity.badRequest().body(response);
    }

    private static Map<String, Object> ok(String messageKey) {
        Map<String, Object> result = new HashMap<>();
        result.put("success", true);
        result.put("messageKey", messageKey);
        return result;
    }

    private static Map<String, Object> fail(String messageKey, String message) {
        Map<String, Object> result = new HashMap<>();
        result.put("success", false);
        result.put("messageKey", messageKey);
        result.put("message", message);
        return result;
    }
}
