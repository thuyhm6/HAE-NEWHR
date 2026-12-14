package com.ait.hrm.home.controller;

import com.ait.hrm.home.dto.HrmHomeAnalyticsDto;
import com.ait.hrm.home.dto.HrmHomePersonDto;
import com.ait.hrm.home.dto.HrmHomeSummaryDto;
import com.ait.hrm.home.service.HrmHomeService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseBody;

import javax.servlet.http.HttpSession;
import java.util.Collections;
import java.util.List;

/**
 * API cho trang chủ HR Management System (route Angular /hrm-dashboard, view do
 * HomeController#hrmDashboard phục vụ) - port từ LoginCtroller#loginHome (login/home.jsp +
 * main_hub.jsp) và LoginCtroller#getPersonInfo dự án cũ.
 * Chỉ user có menu HRM (session "hasSysTypeZeroMenus", set lúc đăng nhập - xem AuthController)
 * mới gọi được, vì dữ liệu là thống kê/danh sách nhân sự toàn công ty.
 */
@Controller
@RequestMapping("/hrm/home")
public class HrmHomeController {

    private static final Logger log = LoggerFactory.getLogger(HrmHomeController.class);

    @Autowired
    private HrmHomeService service;

    @GetMapping("/api/summary")
    @ResponseBody
    public ResponseEntity<HrmHomeSummaryDto> getSummary(HttpSession session) {
        if (!canAccessHrm(session)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        return ResponseEntity.ok(service.getSummary());
    }

    @GetMapping("/api/personList")
    @ResponseBody
    public ResponseEntity<List<HrmHomePersonDto>> getPersonList(
            @RequestParam String type,
            @RequestParam String flag,
            HttpSession session) {
        if (!canAccessHrm(session)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        try {
            return ResponseEntity.ok(service.getPersonList(type, flag));
        } catch (IllegalArgumentException e) {
            log.warn("Tham số không hợp lệ khi lấy danh sách nhân viên trang chủ HRM: {}", e.getMessage());
            return ResponseEntity.badRequest().body(Collections.emptyList());
        }
    }

    @GetMapping("/api/analytics")
    @ResponseBody
    public ResponseEntity<HrmHomeAnalyticsDto> getAnalytics(HttpSession session) {
        if (!canAccessHrm(session)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        return ResponseEntity.ok(service.getAnalytics());
    }

    private boolean canAccessHrm(HttpSession session) {
        return Boolean.TRUE.equals(session.getAttribute("hasSysTypeZeroMenus"));
    }
}
