package com.ait.hrm.empinfo.controller;

import com.ait.exception.BaseException;
import com.ait.hrm.empinfo.dto.EmpInfoRecordDto;
import com.ait.hrm.empinfo.dto.EmpInfoSearchRequest;
import com.ait.hrm.empinfo.dto.EmpInfoSearchRowDto;
import com.ait.hrm.empinfo.service.HrEmpInfoRecordService;
import com.ait.hrm.empinfo.service.HrEmpInfoSearchService;
import com.ait.util.AngularIndexService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseBody;
import org.springframework.web.multipart.MultipartFile;

import javax.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Nhóm trang tra cứu thông tin nhân viên /hrm/empinfo/*Search - port EmpInfoCtroller#emergencyAddressSearch,
 * #familySearch, #experienceSearch, #educationSearch, #bidSearch, #gradeSearch, #addressSearch, #recognitionSearch,
 * #punishmentSearch, #retireSearch (+ bản mẫu / import Excel của ExcelExportCtroller / ExcelImportCtroller) dự án cũ.
 *
 * <p>View của educationSearch, addressSearch, familySearch, emergencyAddressSearch, recognitionSearch,
 * punishmentSearch, viewWorkInformation đã khai báo ở {@link HrEmpinfoController}; ở đây chỉ thêm 4 view còn thiếu.</p>
 */
@Controller
@RequestMapping("/hrm/empinfo")
public class HrEmpInfoSearchController {

    private static final Logger log = LoggerFactory.getLogger(HrEmpInfoSearchController.class);

    @Autowired
    private HrEmpInfoSearchService service;

    @Autowired
    private HrEmpInfoRecordService recordService;

    @Autowired
    private AngularIndexService angularIndexService;

    @GetMapping("/experienceSearch")
    public String viewExperienceSearch(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/retireSearch")
    public String viewRetireSearch(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/gradeSearch")
    public String viewGradeSearch(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/bidSearch")
    public String viewBidSearch(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    /** Tra cứu chứng chỉ ngoại ngữ - port EmpInfoCtroller#ForeignLanguageSearch (kind = language). */
    @GetMapping("/ForeignLanguageSearch")
    public String viewForeignLanguageSearch(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    /** Tra cứu xác nhận cam kết tuân thủ - port EmpInfoCtroller#ComplianceSearch (kind = compliance). */
    @GetMapping("/ComplianceSearch")
    public String viewComplianceSearch(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    /** Tra cứu theo loại trang (req.kind). */
    @PostMapping("/api/infoSearch/list")
    @ResponseBody
    public ResponseEntity<List<EmpInfoSearchRowDto>> search(@RequestBody EmpInfoSearchRequest req) {
        try {
            return ResponseEntity.ok(service.search(req));
        } catch (BaseException e) {
            log.warn("Tra cuu thong tin nhan vien khong hop le: {}", e.getUserMessage());
            return ResponseEntity.badRequest().body(Collections.emptyList());
        }
    }

    /** Bản mẫu import .xlsx (kind = recognition | punishment | education). */
    @GetMapping("/api/infoSearch/template/{kind}")
    public ResponseEntity<byte[]> downloadTemplate(@PathVariable String kind) {
        String fileName;
        switch (kind) {
            case HrEmpInfoSearchService.IMPORT_RECOGNITION:
                fileName = "Reward_Information.xlsx";
                break;
            case HrEmpInfoSearchService.IMPORT_PUNISHMENT:
                fileName = "Discipline_Information.xlsx";
                break;
            case HrEmpInfoSearchService.IMPORT_EDUCATION:
                fileName = "EduProcess_Info_Temp.xlsx";
                break;
            default:
                return ResponseEntity.badRequest().build();
        }
        byte[] body;
        try {
            body = service.buildTemplate(kind);
        } catch (BaseException e) {
            log.error("Loi tao ban mau import kind={}: {}", kind, e.getUserMessage());
            return ResponseEntity.internalServerError().build();
        }
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + fileName + "\"")
                .contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .body(body);
    }

    /** Import Excel (kind = recognition | punishment | education). */
    @PostMapping("/api/infoSearch/import/{kind}")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> importExcel(@PathVariable String kind,
                                                           @RequestParam("file") MultipartFile file) {
        try {
            return ResponseEntity.ok(service.importExcel(kind, file));
        } catch (BaseException e) {
            Map<String, Object> result = new HashMap<>();
            result.put("success", false);
            result.put("messageKey", "common.importError");
            result.put("message", e.getUserMessage());
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            log.error("Loi import Excel kind={}", kind, e);
            Map<String, Object> result = new HashMap<>();
            result.put("success", false);
            result.put("messageKey", "common.importError");
            result.put("message", "Lỗi hệ thống khi import.");
            return ResponseEntity.ok(result);
        }
    }

    // ===================== Thêm / Sửa / Xóa (modal dùng chung theo kind) =====================

    /** Chi tiết 1 bản ghi để mở modal Sửa. */
    @GetMapping("/api/infoSearch/record")
    @ResponseBody
    public ResponseEntity<?> getRecord(@RequestParam("kind") String kind, @RequestParam("recordNo") String recordNo) {
        try {
            return ResponseEntity.ok(recordService.getRecord(kind, recordNo));
        } catch (BaseException e) {
            return ResponseEntity.badRequest().body(fail(e.getErrorCode(), e.getUserMessage()));
        }
    }

    /**
     * Thêm (recordNo rỗng) / Sửa. Multipart: part "data" = JSON {@link EmpInfoRecordDto}; part "file" (tùy chọn)
     * = file đính kèm chứng chỉ ngoại ngữ.
     */
    @PostMapping("/api/infoSearch/record/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> saveRecord(@RequestPart("data") EmpInfoRecordDto data,
                                                          @RequestPart(value = "file", required = false) MultipartFile file) {
        try {
            String recordNo = recordService.save(data, file);
            Map<String, Object> result = new HashMap<>();
            result.put("success", true);
            result.put("messageKey", "common.saveSuccess");
            result.put("message", "Lưu thành công.");
            result.put("recordNo", recordNo);
            return ResponseEntity.ok(result);
        } catch (BaseException e) {
            return ResponseEntity.ok(fail(e.getErrorCode(), e.getUserMessage()));
        }
    }

    /** Xóa các dòng đã tick: body {"recordNos": ["1", "2"]}. */
    @PostMapping("/api/infoSearch/record/delete/{kind}")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> deleteRecords(@PathVariable String kind,
                                                             @RequestBody Map<String, List<String>> body) {
        try {
            int count = recordService.delete(kind, body == null ? null : body.get("recordNos"));
            Map<String, Object> result = new HashMap<>();
            result.put("success", true);
            result.put("messageKey", "common.deleteSuccess");
            result.put("message", "Xóa thành công.");
            result.put("count", count);
            return ResponseEntity.ok(result);
        } catch (BaseException e) {
            return ResponseEntity.ok(fail(e.getErrorCode(), e.getUserMessage()));
        }
    }

    private static Map<String, Object> fail(String messageKey, String message) {
        Map<String, Object> result = new HashMap<>();
        result.put("success", false);
        result.put("messageKey", messageKey);
        result.put("message", message);
        return result;
    }
}
