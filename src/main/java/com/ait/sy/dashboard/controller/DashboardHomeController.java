package com.ait.sy.dashboard.controller;

import com.ait.exception.BusinessException;
import com.ait.sy.dashboard.dto.DashboardHomeDto;
import com.ait.sy.dashboard.dto.DashboardNoticeDto;
import com.ait.sy.dashboard.service.DashboardHomeService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseBody;

import java.util.HashMap;
import java.util.Map;

/**
 * API trang chủ ESS (route Angular /dashboard) - port từ LoginCtroller#loginHomePartner
 * (login/home_partner.jsp + main_partner.jsp) dự án cũ. Trang view /dashboard vẫn do
 * HomeController#dashboard phục vụ.
 */
@Controller
@RequestMapping("/api/dashboard/home")
public class DashboardHomeController {

    private static final Logger log = LoggerFactory.getLogger(DashboardHomeController.class);

    @Autowired
    private DashboardHomeService dashboardHomeService;

    /** Dữ liệu trang chủ; roleGroup tương đương tham số defaultRoleGroupName của bản cũ. */
    @GetMapping
    @ResponseBody
    public ResponseEntity<DashboardHomeDto> getHome(
            @RequestParam(value = "roleGroup", required = false) String roleGroup) {
        return ResponseEntity.ok(dashboardHomeService.getHome(roleGroup));
    }

    /** Chi tiết thông báo - thay dialog /sys/notice/viewNotice?ID=... của bản cũ. */
    @GetMapping("/notice")
    @ResponseBody
    public ResponseEntity<?> getNotice(@RequestParam("id") String id) {
        try {
            DashboardNoticeDto notice = dashboardHomeService.getNotice(id);
            return ResponseEntity.ok(notice);
        } catch (BusinessException e) {
            log.warn("Không lấy được thông báo id={}: {}", id, e.getUserMessage());
            Map<String, Object> body = new HashMap<>();
            body.put("success", false);
            body.put("messageKey", e.getErrorCode());
            body.put("message", e.getUserMessage());
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(body);
        }
    }

    /** Đánh dấu đã đọc 1 dòng SY_AFFIRM_EMAIL - bản cũ truyền READ_FLAG=1 khi mở dialog chi tiết. */
    @PostMapping("/markRead")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> markRead(@RequestBody Map<String, String> body) {
        Map<String, Object> result = new HashMap<>();
        String seq = body == null ? null : body.get("seq");
        if (seq == null || seq.trim().isEmpty()) {
            result.put("success", false);
            result.put("messageKey", "dashboard.home.invalidParam");
            result.put("message", "Thiếu tham số seq.");
            return ResponseEntity.badRequest().body(result);
        }
        dashboardHomeService.markRead(seq.trim());
        result.put("success", true);
        return ResponseEntity.ok(result);
    }
}
