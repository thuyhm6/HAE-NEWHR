package com.ait.ess.empinfo.controller;

import com.ait.sy.dashboard.dto.DashboardBirthdayDto;
import com.ait.sy.dashboard.service.DashboardHomeService;
import com.ait.util.AngularIndexService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseBody;

import javax.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;

/**
 * Danh sách sinh nhật - trang "Xem thêm" của tab Sinh nhật ở trang chủ ESS
 * (link /ess/empinfo/viewBrithList trong login/main_partner.jsp dự án cũ).
 * Dữ liệu dùng lại query "getBirthdayList" đã port ở DashboardHomeMapper (cùng phạm vi phân quyền).
 */
@Controller
@RequestMapping("/ess/empinfo")
public class EssBirthListController {

    private static final Logger log = LoggerFactory.getLogger(EssBirthListController.class);

    @Autowired
    private AngularIndexService angularIndexService;

    @Autowired
    private DashboardHomeService dashboardHomeService;

    /** URL giữ nguyên như dự án cũ (kể cả lỗi chính tả "Brith"). */
    @GetMapping("/viewBrithList")
    public String viewBrithList(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/api/birthList/list")
    @ResponseBody
    public ResponseEntity<List<DashboardBirthdayDto>> getBirthList(
            @RequestParam(value = "month", required = false) String month,
            @RequestParam(value = "keyword", required = false) String keyword) {
        log.debug("API danh sách sinh nhật month={}, keyword={}", month, keyword);
        return ResponseEntity.ok(dashboardHomeService.getBirthdayList(month, keyword));
    }
}
