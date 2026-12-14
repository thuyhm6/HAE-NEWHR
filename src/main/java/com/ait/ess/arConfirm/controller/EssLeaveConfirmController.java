package com.ait.ess.arConfirm.controller;

import com.ait.ess.arConfirm.dto.EssAttendanceExConfirmDto;
import com.ait.ess.arConfirm.dto.EssLeaveConfirmDto;
import com.ait.ess.arConfirm.service.EssAttendanceExConfirmService;
import com.ait.ess.arConfirm.service.EssLeaveConfirmService;
import com.ait.sy.sys.dto.DataTablesResponse;
import com.ait.util.AngularIndexService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.*;

import javax.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Controller
@RequestMapping("/ess/arConfirm")
public class EssLeaveConfirmController {

    private static final Logger log = LoggerFactory.getLogger(EssLeaveConfirmController.class);

    @Autowired
    private EssLeaveConfirmService service;

    @Autowired
    private EssAttendanceExConfirmService attendanceExConfirmService;

    @Autowired
    private AngularIndexService angularIndexService;

    @GetMapping("/viewAttendanceExConfirm")
    public String viewAttendanceExConfirm(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/api/attendanceExConfirm/list")
    @ResponseBody
    public ResponseEntity<DataTablesResponse<EssAttendanceExConfirmDto>> getAttendanceExConfirmList(
            @RequestParam(required = false) String searchEmpId,
            @RequestParam(required = false) String fromDate,
            @RequestParam(required = false) String toDate,
            @RequestParam(required = false) String confirmFlag,
            @RequestParam(required = false) String deptNo,
            @RequestParam(required = false) String postFamily,
            @RequestParam(required = false) String empTypeCode,
            @RequestParam(defaultValue = "1") int draw,
            @RequestParam(defaultValue = "0") int start,
            @RequestParam(defaultValue = "25") int length) {

        EssAttendanceExConfirmDto dto = new EssAttendanceExConfirmDto();
        dto.setSearchEmpId(searchEmpId);
        dto.setFromDate(fromDate);
        dto.setToDate(toDate);
        dto.setSearchConfirmFlag(confirmFlag);
        dto.setSearchDeptNo(deptNo);
        dto.setSearchPostFamily(postFamily);
        dto.setSearchEmpTypeCode(empTypeCode);
        dto.setDraw(draw);
        dto.setStart(start);
        dto.setLength(length);

        return ResponseEntity.ok(attendanceExConfirmService.getPageList(dto));
    }

    @PostMapping("/api/attendanceExConfirm/confirm")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> confirmAttendanceEx(@RequestBody Map<String, Object> body) {
        Map<String, Object> response = new HashMap<>();
        String applyNo = (String) body.get("applyNo");
        String flag = (String) body.get("flag");
        String hrComment = (String) body.getOrDefault("hrComment", "");

        try {
            String message = attendanceExConfirmService.confirmAttendanceEx(applyNo, flag, hrComment);
            if (message != null && !message.isEmpty() && !"OK".equalsIgnoreCase(message)) {
                response.put("success", false);
                response.put("error", message);
            } else {
                response.put("success", true);
            }
        } catch (Exception e) {
            log.error("[EssLeaveConfirmController] confirmAttendanceEx error, applyNo={}", applyNo, e);
            response.put("success", false);
            response.put("error", e.getMessage());
        }
        return ResponseEntity.ok(response);
    }

    @PostMapping("/api/attendanceExConfirm/confirmBatch")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> confirmAttendanceExBatch(@RequestBody Map<String, Object> body) {
        Map<String, Object> response = new HashMap<>();
        @SuppressWarnings("unchecked")
        List<String> applyNos = (List<String>) body.get("applyNos");
        String flag = (String) body.get("flag");
        String hrComment = (String) body.getOrDefault("hrComment", "");

        if (applyNos == null || applyNos.isEmpty()) {
            response.put("success", false);
            response.put("error", "Không có đơn nào được chọn.");
            return ResponseEntity.ok(response);
        }

        List<String> errors = new ArrayList<>();
        for (String applyNo : applyNos) {
            try {
                String message = attendanceExConfirmService.confirmAttendanceEx(applyNo, flag, hrComment);
                if (message != null && !message.isEmpty() && !"OK".equalsIgnoreCase(message)) {
                    errors.add(applyNo + ": " + message);
                }
            } catch (Exception e) {
                log.error("[EssLeaveConfirmController] confirmAttendanceExBatch error, applyNo={}", applyNo, e);
                errors.add(applyNo + ": " + e.getMessage());
            }
        }

        if (errors.isEmpty()) {
            response.put("success", true);
        } else {
            response.put("success", false);
            response.put("error", String.join("\n", errors));
        }
        return ResponseEntity.ok(response);
    }

    @GetMapping("/viewLeaveConfirmList")
    public String viewLeaveConfirmList(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/api/leaveConfirm/list")
    @ResponseBody
    public ResponseEntity<DataTablesResponse<EssLeaveConfirmDto>> getList(
            @RequestParam(required = false) String searchEmpId,
            @RequestParam(required = false) String searchLocalName,
            @RequestParam(required = false) String fromDate,
            @RequestParam(required = false) String toDate,
            @RequestParam(required = false) String searchLeaveTypeCode,
            @RequestParam(required = false) String confirmFlag,
            @RequestParam(required = false) String deptNo,
            @RequestParam(required = false) String empTypeCode,
            @RequestParam(defaultValue = "1") int draw,
            @RequestParam(defaultValue = "0") int start,
            @RequestParam(defaultValue = "25") int length) {

        EssLeaveConfirmDto dto = new EssLeaveConfirmDto();
        dto.setSearchEmpId(searchEmpId);
        dto.setSearchLocalName(searchLocalName);
        dto.setFromDate(fromDate);
        dto.setToDate(toDate);
        dto.setSearchLeaveTypeCode(searchLeaveTypeCode);
        dto.setSearchConfirmFlag(confirmFlag);
        dto.setSearchDeptNo(deptNo);
        dto.setSearchEmpTypeCode(empTypeCode);
        dto.setDraw(draw);
        dto.setStart(start);
        dto.setLength(length);

        return ResponseEntity.ok(service.getPageList(dto));
    }

    // ── Xác nhận nộp giấy tờ nghỉ ốm (port từ ArConfirmCtroller#viewSickLeaveProofConfirmList dự án cũ) ──

    @GetMapping("/viewSickLeaveProofConfirmList")
    public String viewSickLeaveProofConfirmList(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/api/sickLeaveProof/list")
    @ResponseBody
    public ResponseEntity<DataTablesResponse<EssLeaveConfirmDto>> getSickLeaveProofList(
            @RequestParam(required = false) String searchEmpId,
            @RequestParam(required = false) String fromDate,
            @RequestParam(required = false) String toDate,
            @RequestParam(required = false) String deptNo,
            @RequestParam(required = false) String empTypeCode,
            @RequestParam(required = false) String proofYn,
            @RequestParam(defaultValue = "1") int draw,
            @RequestParam(defaultValue = "0") int start,
            @RequestParam(defaultValue = "50") int length) {

        EssLeaveConfirmDto dto = new EssLeaveConfirmDto();
        dto.setSearchEmpId(searchEmpId);
        dto.setFromDate(fromDate);
        dto.setToDate(toDate);
        dto.setSearchDeptNo(deptNo);
        dto.setSearchEmpTypeCode(empTypeCode);
        dto.setSearchProofYn(proofYn);
        dto.setDraw(draw);
        dto.setStart(start);
        dto.setLength(length);

        return ResponseEntity.ok(service.getSickLeaveProofPageList(dto));
    }

    /** Port từ ArConfirmCtroller#sickLeaveProofConfirm - body: { applyNos: [...], flag: "1" }. */
    @PostMapping("/api/sickLeaveProof/confirm")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> confirmSickLeaveProof(@RequestBody Map<String, Object> body) {
        Map<String, Object> response = new HashMap<>();
        @SuppressWarnings("unchecked")
        List<String> applyNos = (List<String>) body.get("applyNos");
        String flag = body.get("flag") != null ? String.valueOf(body.get("flag")) : "1";

        if (applyNos == null || applyNos.isEmpty()) {
            response.put("success", false);
            response.put("messageKey", "ar.viewPOtApplyInfoConfirmList.QINGXIANGOUXUANCAOZUOSHUJU.b");
            response.put("message", "Xin chọn dữ liệu thực hiện");
            return ResponseEntity.ok(response);
        }
        try {
            service.confirmSickLeaveProof(applyNos, flag);
            response.put("success", true);
            response.put("messageKey", "pa.salary.canShu.caozuo_success");
            response.put("message", "Thực hiện thành công!");
        } catch (Exception e) {
            log.error("[EssLeaveConfirmController] confirmSickLeaveProof error, applyNos={}", applyNos, e);
            response.put("success", false);
            response.put("messageKey", "pa.salary.canShu.caozuo_fail");
            response.put("message", "Thực hiện thất bại!");
        }
        return ResponseEntity.ok(response);
    }

    @PostMapping("/api/leaveConfirm/confirm")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> confirm(@RequestBody Map<String, Object> body) {
        Map<String, Object> response = new HashMap<>();
        String applyNo = (String) body.get("applyNo");
        String flag = (String) body.get("flag");
        String hrComment = (String) body.getOrDefault("hrComment", "");

        try {
            String message = service.confirmLeave(applyNo, flag, hrComment);
            if (message != null && !message.isEmpty() && !"OK".equalsIgnoreCase(message)) {
                response.put("success", false);
                response.put("error", message);
            } else {
                response.put("success", true);
            }
        } catch (Exception e) {
            log.error("[EssLeaveConfirmController] confirm error, applyNo={}", applyNo, e);
            response.put("success", false);
            response.put("error", e.getMessage());
        }
        return ResponseEntity.ok(response);
    }

    @PostMapping("/api/leaveConfirm/confirmBatch")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> confirmBatch(@RequestBody Map<String, Object> body) {
        Map<String, Object> response = new HashMap<>();
        @SuppressWarnings("unchecked")
        List<String> applyNos = (List<String>) body.get("applyNos");
        String flag = (String) body.get("flag");
        String hrComment = (String) body.getOrDefault("hrComment", "");

        if (applyNos == null || applyNos.isEmpty()) {
            response.put("success", false);
            response.put("error", "Không có đơn nào được chọn.");
            return ResponseEntity.ok(response);
        }

        List<String> errors = new ArrayList<>();
        for (String applyNo : applyNos) {
            try {
                String message = service.confirmLeave(applyNo, flag, hrComment);
                if (message != null && !message.isEmpty() && !"OK".equalsIgnoreCase(message)) {
                    errors.add(applyNo + ": " + message);
                }
            } catch (Exception e) {
                log.error("[EssLeaveConfirmController] confirmBatch error, applyNo={}", applyNo, e);
                errors.add(applyNo + ": " + e.getMessage());
            }
        }

        if (errors.isEmpty()) {
            response.put("success", true);
        } else {
            response.put("success", false);
            response.put("error", String.join("\n", errors));
        }
        return ResponseEntity.ok(response);
    }
}
