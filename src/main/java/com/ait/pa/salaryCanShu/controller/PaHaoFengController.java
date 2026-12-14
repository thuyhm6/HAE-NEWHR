package com.ait.pa.salaryCanShu.controller;

import com.ait.exception.BusinessException;
import com.ait.pa.salaryCanShu.dto.PaHaoFengAddRequest;
import com.ait.pa.salaryCanShu.dto.PaHaoFengDto;
import com.ait.pa.salaryCanShu.dto.PaHaoFengPayStepDto;
import com.ait.pa.salaryCanShu.dto.PaHaoFengSaveRequest;
import com.ait.pa.salaryCanShu.service.PaHaoFengService;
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
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Bậc lương (/pa/salaryCanShu/viewHaoFengSetList) - port từ SalaryCanShuCtroller#viewHaoFengSetList,
 * #addHaoFengGuanLiInfo, #updateHaoFengSheZhiInfo, #deleteHaoFengSheZhiInfo, #viewHaoFeng dự án cũ.
 * Xuất Excel (viewHaoFengSetListExcel bản cũ) làm phía client từ API list.
 */
@Controller
@RequestMapping("/pa/salaryCanShu")
public class PaHaoFengController {

    private static final Logger log = LoggerFactory.getLogger(PaHaoFengController.class);

    @Autowired
    private PaHaoFengService service;

    @Autowired
    private AngularIndexService angularIndexService;

    @GetMapping("/viewHaoFengSetList")
    public String viewHaoFengSetList(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    /**
     * Danh sách bậc lương. activity không truyền = '1' (mặc định "Sử dụng" như bản cũ);
     * truyền rỗng = tất cả.
     */
    @GetMapping("/api/haoFeng/list")
    @ResponseBody
    public ResponseEntity<List<PaHaoFengDto>> getList(
            @RequestParam(required = false) String postGradeNo,
            @RequestParam(required = false) String payStep,
            @RequestParam(required = false) String activity) {
        PaHaoFengDto params = new PaHaoFengDto();
        params.setSearchPostGradeNo(postGradeNo);
        params.setSearchPayStep(payStep);
        params.setSearchActivity(activity == null ? "1" : activity);
        return ResponseEntity.ok(service.getList(params));
    }

    /** Bậc lương của chức vụ - port từ viewHaoFeng (dropdown phụ thuộc chức vụ). */
    @GetMapping("/api/haoFeng/payStepList")
    @ResponseBody
    public ResponseEntity<List<PaHaoFengPayStepDto>> getPayStepList(@RequestParam(required = false) String postGradeNo) {
        if (postGradeNo == null || postGradeNo.trim().isEmpty()) {
            return ResponseEntity.ok(Collections.emptyList());
        }
        return ResponseEntity.ok(service.getPayStepList(postGradeNo));
    }

    @PostMapping("/api/haoFeng/add")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> add(@Valid @RequestBody PaHaoFengAddRequest request) {
        Map<String, Object> result = new HashMap<>();
        try {
            service.add(request);
            result.put("success", true);
            result.put("messageKey", "alert.message.add_success");
        } catch (BusinessException e) {
            result.put("success", false);
            result.put("messageKey", e.getErrorCode());
            result.put("message", e.getUserMessage());
        } catch (Exception e) {
            log.error("Lỗi khi thêm bậc lương", e);
            result.put("success", false);
            result.put("messageKey", "alert.message.add_fail");
            result.put("message", e.getMessage());
        }
        return ResponseEntity.ok(result);
    }

    @PostMapping("/api/haoFeng/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> save(@Valid @RequestBody PaHaoFengSaveRequest request) {
        Map<String, Object> result = new HashMap<>();
        try {
            int updated = service.save(request);
            result.put("success", true);
            result.put("updated", updated);
            result.put("messageKey", "alert.message.save_success");
        } catch (BusinessException e) {
            result.put("success", false);
            result.put("messageKey", e.getErrorCode());
            result.put("message", e.getUserMessage());
        } catch (Exception e) {
            log.error("Lỗi khi lưu bậc lương", e);
            result.put("success", false);
            result.put("messageKey", "alert.message.update_fail");
            result.put("message", e.getMessage());
        }
        return ResponseEntity.ok(result);
    }

    /** "Không sử dụng" các dòng đã chọn (ACTIVITY = 0) - port từ deleteHaoFengSheZhiInfo. */
    @PostMapping("/api/haoFeng/disable")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> disable(@RequestBody List<Long> seqs) {
        Map<String, Object> result = new HashMap<>();
        if (seqs == null || seqs.isEmpty()) {
            result.put("success", false);
            result.put("messageKey", "pa.viewHaoFengSetList.QINGXUANZECAOZUOXINXI.b");
            return ResponseEntity.badRequest().body(result);
        }
        try {
            result.put("updated", service.disable(seqs));
            result.put("success", true);
            result.put("messageKey", "pa.salary.canShu.caozuo_success");
        } catch (Exception e) {
            log.error("Lỗi khi ngừng sử dụng bậc lương", e);
            result.put("success", false);
            result.put("messageKey", "alert.message.update_fail");
            result.put("message", e.getMessage());
        }
        return ResponseEntity.ok(result);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    @ResponseBody
    public ResponseEntity<Map<String, Object>> handleValidationException(MethodArgumentNotValidException e) {
        log.warn("Dữ liệu bậc lương không hợp lệ: {}", e.getMessage());
        Map<String, Object> response = new HashMap<>();
        response.put("success", false);
        response.put("messageKey", "hfs.msg.invalidInput");
        response.put("message", e.getBindingResult().getFieldErrors().stream()
                .map(err -> err.getField() + ": " + err.getDefaultMessage())
                .reduce((a, b) -> a + "; " + b).orElse(""));
        return ResponseEntity.ok(response);
    }
}
