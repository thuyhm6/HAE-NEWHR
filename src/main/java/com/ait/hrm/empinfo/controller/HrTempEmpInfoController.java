package com.ait.hrm.empinfo.controller;

import com.ait.exception.BaseException;
import com.ait.hrm.empinfo.dto.TempEmpInfoDto;
import com.ait.hrm.empinfo.dto.TempEmpInfoSaveRequest;
import com.ait.hrm.empinfo.service.HrTempEmpInfoService;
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
import org.springframework.web.multipart.MultipartFile;

import javax.servlet.http.HttpServletResponse;
import javax.validation.Valid;
import java.io.IOException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Sự việc đặc biệt (/hrm/empinfo/viewTempEmpInfoList) - port EmpInfoCtroller#viewTempEmpInfoList,
 * #addTempEmpInfoList/#addTempEmpInfo, #updateTempEmpInfo/#updateTempEmpInfoSpecial, #deleteSpecialMatter
 * và hrm/empinfo/viewTempEmpInfoList.jsp (+ addTempEmpInfoList.jsp, updateTempEmpInfo.jsp) dự án cũ.
 */
@Controller
@RequestMapping("/hrm/empinfo")
public class HrTempEmpInfoController {

    private static final Logger log = LoggerFactory.getLogger(HrTempEmpInfoController.class);

    @Autowired
    private HrTempEmpInfoService service;

    @Autowired
    private AngularIndexService angularIndexService;

    @GetMapping("/viewTempEmpInfoList")
    public String viewTempEmpInfoList(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    /** Danh sách theo điều kiện (bản cũ: viewSpecialMatter với tiền tố seach_). Ngày dạng DD/MM/YYYY. */
    @GetMapping("/api/tempEmpInfo/list")
    @ResponseBody
    public ResponseEntity<List<TempEmpInfoDto>> getList(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String deptNo,
            @RequestParam(required = false) String inforDisCode,
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate) {
        TempEmpInfoDto params = new TempEmpInfoDto();
        params.setKeyword(trimToNull(keyword));
        params.setDeptNo(trimToNull(deptNo));
        params.setSearchInforDisCode(trimToNull(inforDisCode));
        params.setSearchStartDate(trimToNull(startDate));
        params.setSearchEndDate(trimToNull(endDate));
        return ResponseEntity.ok(service.getList(params));
    }

    @GetMapping("/api/tempEmpInfo/detail")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> getDetail(@RequestParam String specialNo) {
        Map<String, Object> result = new HashMap<>();
        try {
            result.put("success", true);
            result.put("data", service.getDetail(specialNo));
        } catch (BaseException e) {
            result.put("success", false);
            result.put("messageKey", "ess.message.NOT_FOUND_DATA");
            result.put("message", e.getUserMessage());
        } catch (Exception e) {
            log.error("Loi lay chi tiet su viec dac biet specialNo={}", specialNo, e);
            result.put("success", false);
            result.put("messageKey", "common.loadError");
            result.put("message", "Loi he thong.");
        }
        return ResponseEntity.ok(result);
    }

    /** Thêm (specialNo rỗng) / Sửa. Trả specialNo để frontend upload file đính kèm (chỉ khi thêm như bản cũ). */
    @PostMapping("/api/tempEmpInfo/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> save(@Valid @RequestBody TempEmpInfoSaveRequest request) {
        boolean isNew = request.getSpecialNo() == null || request.getSpecialNo().trim().isEmpty();
        Map<String, Object> result = new HashMap<>();
        try {
            String specialNo = service.save(request);
            result.put("success", true);
            result.put("specialNo", specialNo);
            result.put("messageKey", "alert.message.add_success");
        } catch (BaseException e) {
            result.put("success", false);
            result.put("messageKey", "alert.message.add_fail");
            result.put("message", e.getUserMessage());
        } catch (Exception e) {
            log.error("Loi {} su viec dac biet", isNew ? "them" : "sua", e);
            result.put("success", false);
            result.put("messageKey", "alert.message.add_fail");
            result.put("message", "Loi he thong.");
        }
        return ResponseEntity.ok(result);
    }

    /** Xóa nhiều dòng đã chọn (bản cũ: jsonData [{SPECIAL_NO}] -> UPDATE ACTIVITY = 0). */
    @PostMapping("/api/tempEmpInfo/delete")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> delete(@RequestBody Map<String, List<String>> body) {
        Map<String, Object> result = new HashMap<>();
        List<String> specialNos = body == null ? null : body.get("specialNos");
        if (specialNos == null || specialNos.isEmpty()) {
            result.put("success", false);
            result.put("messageKey", "ar.alert.message.viewArAnnualStandard.chooseinfo");
            return ResponseEntity.ok(result);
        }
        try {
            int count = service.delete(specialNos);
            result.put("success", true);
            result.put("count", count);
            result.put("messageKey", "alert.message.delete_success");
        } catch (Exception e) {
            log.error("Loi xoa su viec dac biet specialNos={}", specialNos, e);
            result.put("success", false);
            result.put("messageKey", "alert.message.delete_fail");
            result.put("message", "Loi he thong.");
        }
        return ResponseEntity.ok(result);
    }

    /** File đính kèm khi thêm mới (bản cũ: uploadAttDialogInsert_new -> ESS_FILE APPLY_TYPE=hrSpecialMatter). */
    @PostMapping("/api/tempEmpInfo/uploadFile")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> uploadFile(@RequestParam("specialNo") String specialNo,
                                                          @RequestParam("file") MultipartFile file) {
        Map<String, Object> result = new HashMap<>();
        try {
            service.uploadFile(specialNo, file);
            result.put("success", true);
        } catch (BaseException e) {
            result.put("success", false);
            result.put("message", e.getUserMessage());
        } catch (Exception e) {
            log.error("Loi upload file su viec dac biet specialNo={}", specialNo, e);
            result.put("success", false);
            result.put("message", "Loi he thong khi luu file.");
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

    private static String trimToNull(String v) {
        return v == null || v.trim().isEmpty() ? null : v.trim();
    }
}
