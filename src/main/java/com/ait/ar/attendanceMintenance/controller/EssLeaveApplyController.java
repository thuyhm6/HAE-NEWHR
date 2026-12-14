package com.ait.ar.attendanceMintenance.controller;

import com.ait.ar.attendanceMintenance.dto.ArOvertimeManagentDto;
import com.ait.ar.attendanceMintenance.dto.EssLeaveApplyDto;
import com.ait.ar.attendanceMintenance.dto.EssLeaveApplyImportTempDto;
import com.ait.sy.syAffirm.dto.SyAffirmEmailDto;
import com.ait.ar.attendanceMintenance.service.EssLeaveApplyService;
import com.ait.sy.syAffirm.service.SyAffirmEmailService;
import com.ait.util.AngularIndexService;
import com.ait.util.MailSendApprovalManager;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.*;

import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.io.IOException;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Controller
@RequestMapping("/ar/attendanceMintenance")
public class EssLeaveApplyController {
    private static final Logger log = LoggerFactory.getLogger(EssLeaveApplyController.class);

    @Autowired
    private EssLeaveApplyService service;

    @Autowired
    private SyAffirmEmailService affirmorService;

    @Autowired
    private MailSendApprovalManager mailSendApprovalManager;

    @Autowired
    private AngularIndexService angularIndexService;

    @GetMapping("/viewApplyAttManagentByAnyApproverList")
    public String view(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/viewImportAttendanceTempList")
    public String viewImportAttendanceTempList(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/api/leaveApply/list")
    @ResponseBody
    public ResponseEntity<List<EssLeaveApplyDto>> getList(
            @RequestParam(required = false) String empId,
            @RequestParam(required = false) String localName,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String fromDate,
            @RequestParam(required = false) String toDate,
            @RequestParam(required = false) String affirmFlag,
            @RequestParam(required = false) String confirmFlag,
            @RequestParam(required = false) String leaveTypeCode,
            @RequestParam(required = false) String deptNo,
            @RequestParam(required = false) String postFamily,
            @RequestParam(required = false) String shiftNo,
            @RequestParam(required = false) String cancelFlag) {
        EssLeaveApplyDto dto = new EssLeaveApplyDto();
        dto.setEmpId(empId);
        dto.setLocalName(localName);
        dto.setKeyword(keyword);
        dto.setFromDate(fromDate);
        dto.setToDate(toDate);
        dto.setAffirmFlag(affirmFlag);
        dto.setConfirmFlag(confirmFlag);
        dto.setLeaveTypeCode(leaveTypeCode);
        dto.setDeptNo(deptNo);
        dto.setPostFamily(postFamily);
        dto.setShiftNo(shiftNo);
        dto.setCancelFlag(cancelFlag);
        return ResponseEntity.ok(service.getList(dto));
    }

    @GetMapping("/api/leaveApply/detail")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> getLeaveApplyDetail(
            @RequestParam(name = "applyNo") String applyNo,
            @RequestParam(name = "applyType", required = false) String applyType) {
        return ResponseEntity.ok(service.getLeaveApplyDetail(applyNo, applyType));
    }

    @PostMapping("/api/leaveApply/approvers")
    @ResponseBody
    public ResponseEntity<List<SyAffirmEmailDto>> getApprovers(@RequestParam(name = "applyTypeNo") String applyTypeNo,
            @RequestParam(name = "personId") String personId,
            // Các tham số này có thể null/rỗng theo logic trong DB
            @RequestParam(name = "applyTypeCode", required = false) String applyTypeCode,
            @RequestParam(name = "applyLength", required = false, defaultValue = "0") String applyLength
    ) {
        
        // Gọi phương thức từ tầng Service
        List<SyAffirmEmailDto> affirmorList = affirmorService.findAffirmorList(
                applyTypeNo, 
                personId, 
                applyTypeCode, 
                applyLength
        );

        // 2. Trả về kết quả với HTTP Status 200 (OK)
        return ResponseEntity.ok(affirmorList);
    }

    @PostMapping("/api/leaveApply/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> save(@RequestBody Map<String, Object> params,
                                                    HttpServletRequest request) {
        Map<String, Object> response = new HashMap<>();
        try {
            service.saveLeaveApply(params);
            response.put("success", true);
            response.put("message", "Lưu thành công");

            // Gửi thông tin phê duyệt lên EagleOffice chỉ cho đơn vừa lưu (best-effort)
            String savedApplyNo = params.get("applyNo") != null ? params.get("applyNo").toString() : "";
            try {
                mailSendApprovalManager.sendAffirmInfoEmailApproval(request, savedApplyNo);
            } catch (Exception eagleEx) {
                log.warn("EagleOffice notification failed for applyNo={}: {}", savedApplyNo, eagleEx.getMessage());
            }
        } catch (Exception e) {
            log.error("Failed to save leave application payloadKeys={}",
                    params != null ? params.keySet() : null, e);
            response.put("success", false);
            response.put("error", "Loi he thong khi luu don nghi phep.");
        }
        return ResponseEntity.ok(response);
    }

    @GetMapping("/api/leaveApply/importTemp/list")
    @ResponseBody
    public ResponseEntity<List<EssLeaveApplyImportTempDto>> getImportTempList(
            @RequestParam(name = "errorOnly", required = false) String errorOnly) {
        return ResponseEntity.ok(service.getImportTempList(errorOnly));
    }

    @GetMapping("/api/leaveApply/empDefaultInfo")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> getEmpDefaultInfo(
            @RequestParam String personId) {
        return ResponseEntity.ok(service.getEmpDefaultInfo(personId));
    }

    @GetMapping("/api/leaveApply/affirmorsPreview")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> getAffirmorsPreview(
            @RequestParam String personId,
            @RequestParam(required = false, defaultValue = "") String leaveTypeCode) {
        Map<String, Object> result = new HashMap<>();
        try {
            List<com.ait.sy.syAffirm.dto.SyAffirmEmailDto> list =
                    affirmorService.findAffirmorList("21", personId, leaveTypeCode, "8");
            String affirmStr = "";
            if (list != null && !list.isEmpty()) {
                StringBuilder sb = new StringBuilder();
                for (com.ait.sy.syAffirm.dto.SyAffirmEmailDto dto : list) {
                    if (sb.length() > 0) sb.append(" → ");
                    sb.append(dto.getLocalName() != null ? dto.getLocalName() : "");
                }
                affirmStr = sb.toString();
            }
            result.put("affirmStr", affirmStr);
        } catch (Exception e) {
            log.error("getAffirmorsPreview error personId={}", personId, e);
            result.put("affirmStr", "");
        }
        return ResponseEntity.ok(result);
    }

    @GetMapping("/api/leaveApply/calcLeaveLength")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> calcLeaveLength(
            @RequestParam String personId,
            @RequestParam String fromTime,
            @RequestParam String toTime,
            @RequestParam(required = false, defaultValue = "") String leaveTypeCode) {
        return ResponseEntity.ok(service.calcLeaveLengthForPerson(personId, fromTime, toTime, leaveTypeCode));
    }

    @PostMapping("/api/leaveApply/cancel")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> cancelLeaveApply(@RequestBody Map<String, Object> params) {
        Map<String, Object> response = new HashMap<>();
        try {
            String applyNo = params != null ? String.valueOf(params.getOrDefault("applyNo", "")) : "";
            service.cancelLeaveApplyByApplyNo(applyNo);
            response.put("success", true);
            response.put("message", "Hủy đơn thành công");
        } catch (Exception e) {
            log.error("Failed to cancel leave application applyNo={}", params != null ? params.get("applyNo") : null, e);
            response.put("success", false);
            response.put("error", e.getMessage() != null && !e.getMessage().trim().isEmpty() ? e.getMessage() : "Lỗi hệ thống khi hủy đơn nghỉ phép.");
        }
        return ResponseEntity.ok(response);
    }

    /**
     * Nút "Xóa" màn viewApplyAttManagentByAnyApproverList - port delAttendanceApplyInfoForBatch dự án cũ.
     * Body: { "applyNos": ["..", ".."] }
     */
    @PostMapping("/api/leaveApply/deleteBatch")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> deleteLeaveApplyBatch(@RequestBody Map<String, Object> params) {
        Map<String, Object> response = new HashMap<>();
        List<String> applyNos = new java.util.ArrayList<>();
        Object raw = params != null ? params.get("applyNos") : null;
        if (raw instanceof List) {
            for (Object o : (List<?>) raw) {
                if (o != null && !String.valueOf(o).trim().isEmpty()) {
                    applyNos.add(String.valueOf(o).trim());
                }
            }
        }
        if (applyNos.isEmpty()) {
            response.put("success", false);
            response.put("messageKey", "alert.message.ess.affirmApply.chooseApplyRecordFirstForBatch");
            return ResponseEntity.ok(response);
        }
        try {
            service.deleteLeaveApplyBatch(applyNos);
            response.put("success", true);
            response.put("messageKey", "alert.message.delete_success");
        } catch (Exception e) {
            log.error("Failed to delete leave applications {}", applyNos, e);
            response.put("success", false);
            response.put("messageKey", "alert.message.delete_fail");
            response.put("message", e.getMessage());
        }
        // Hủy đơn chờ duyệt trên EagleOffice (best-effort, giống bản cũ).
        try {
            mailSendApprovalManager.cancelMailApprovalInfo(applyNos);
        } catch (Exception mailEx) {
            log.warn("EagleOffice cancel failed for {}: {}", applyNos, mailEx.getMessage());
        }
        return ResponseEntity.ok(response);
    }

    @PostMapping("/api/leaveApply/resubmit")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> resubmitLeaveApply(@RequestBody Map<String, Object> params, HttpServletRequest request) {
        Map<String, Object> response = new HashMap<>();
        try {
            service.resubmitLeaveApply(params);
            response.put("success", true);
            response.put("message", "Lưu lại đơn thành công");

            // Gửi thông tin phê duyệt lên EagleOffice chỉ cho đơn vừa lưu (best-effort)
            String savedApplyNo = params.get("applyNo") != null ? params.get("applyNo").toString() : "";
            try {
                mailSendApprovalManager.sendAffirmInfoEmailApproval(request, savedApplyNo);
            } catch (Exception eagleEx) {
                log.warn("EagleOffice notification failed for applyNo={}: {}", savedApplyNo, eagleEx.getMessage());
            }
        } catch (Exception e) {
            log.error("Failed to resubmit leave application applyNo={}", params != null ? params.get("applyNo") : null, e);
            response.put("success", false);
            response.put("error", e.getMessage() != null && !e.getMessage().trim().isEmpty() ? e.getMessage() : "Lỗi hệ thống khi lưu lại đơn nghỉ phép.");
        }
        return ResponseEntity.ok(response);
    }

    @PostMapping("/api/leaveApply/importTemp/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> importTempToOfficial() {
        Map<String, Object> response = new HashMap<>();
        try {
            String message = service.importTempToOfficial();
            response.put("success", true);
            response.put("message", message.trim().isEmpty() ? "Luu thanh cong" : message);
        } catch (Exception e) {
            log.error("Failed to import attendance apply temp data", e);
            response.put("success", false);
            response.put("error", e.getMessage() == null || e.getMessage().trim().isEmpty()
                    ? "Loi he thong khi luu du lieu import."
                    : e.getMessage());
        }
        return ResponseEntity.ok(response);
    }
}
