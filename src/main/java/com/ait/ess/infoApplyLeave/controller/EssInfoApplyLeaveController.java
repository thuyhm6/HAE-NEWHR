package com.ait.ess.infoApplyLeave.controller;

import com.ait.ess.infoApplyLeave.dto.EssCardApplyListDto;
import com.ait.ess.infoApplyLeave.service.EssCardApplyListService;
import com.ait.util.AngularIndexService;
import com.ait.exception.BusinessException;
import com.ait.util.MailSendApprovalManager;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.*;

import javax.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Controller
@RequestMapping("/ess/infoApplyLeave")
public class EssInfoApplyLeaveController {

    private static final Logger log = LoggerFactory.getLogger(EssInfoApplyLeaveController.class);

    @Autowired
    private EssCardApplyListService service;

    @Autowired
    private AngularIndexService angularIndexService;

    @Autowired
    private MailSendApprovalManager mailSendApprovalManager;

    @GetMapping("/viewApplyLeaveInfoList")
    public String viewApplyLeaveInfoList(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/viewCheckAttencetanceExForBatchList")
    public String viewCheckAttencetanceExForBatchList(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/api/myCardApply/list")
    @ResponseBody
    public ResponseEntity<List<EssCardApplyListDto>> getMyCardApplyList(
            @RequestParam(required = false) String affirmFlag,
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate) {
        EssCardApplyListDto dto = new EssCardApplyListDto();
        dto.setAffirmFlagSearch(affirmFlag);
        dto.setStartDate(startDate);
        dto.setEndDate(endDate);
        return ResponseEntity.ok(service.getMyList(dto));
    }

    /** Port InfoApplyLeaveCtroller#delApplyLeaveInfo dự án cũ. */
    @PostMapping("/api/myCardApply/cancel")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> cancelMyCardApplyList(
            @RequestBody List<String> applyNos) {
        Map<String, Object> response = new HashMap<>();
        try {
            int count = service.cancelMyList(applyNos);
            response.put("success", true);
            response.put("count", count);
            response.put("messageKey", "alert.message.abnormalAttendanceDeleteBatchSuccess.b");
            // Hủy phê duyệt trên EagleOffice (cancelMailApprovalInfo bản cũ) - best-effort
            try {
                mailSendApprovalManager.cancelMailApprovalInfo(applyNos);
            } catch (Exception eagleEx) {
                log.warn("EagleOffice cancel failed for applyNos={}: {}", applyNos, eagleEx.getMessage());
            }
        } catch (BusinessException e) {
            response.put("success", false);
            response.put("messageKey", e.getErrorCode());
        } catch (Exception e) {
            log.error("Failed to cancel card apply list", e);
            response.put("success", false);
            response.put("messageKey", "alert.message.abnormalAttendanceDeleteBatchFail.b");
            response.put("error", e.getMessage());
        }
        return ResponseEntity.ok(response);
    }
}
