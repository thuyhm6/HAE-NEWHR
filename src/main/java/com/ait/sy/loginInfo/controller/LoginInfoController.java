package com.ait.sy.loginInfo.controller;

import java.io.IOException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import javax.servlet.http.HttpServletResponse;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseBody;

import com.ait.exception.BusinessException;
import com.ait.sy.loginInfo.dto.LoginInfoDto;
import com.ait.sy.loginInfo.dto.UserActionLogDto;
import com.ait.sy.loginInfo.service.LoginInfoService;
import com.ait.util.AngularIndexService;

/**
 * Port LoginInfoCtroller (dự án cũ) - /sys/rightsManagement/viewLoginInfo:
 * danh sách phiên đăng nhập của nhân viên; bấm 1 phiên xem các thao tác trên từng giao diện (mới).
 */
@Controller
@RequestMapping("/sys/rightsManagement")
public class LoginInfoController {

    private static final Logger log = LoggerFactory.getLogger(LoginInfoController.class);

    @Autowired
    private LoginInfoService service;

    @Autowired
    private AngularIndexService angularIndexService;

    @GetMapping("/viewLoginInfo")
    public String viewLoginInfo(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    /** Danh sách phiên. Ngày dạng DD/MM/YYYY; status: ONLINE | ENDED | EXPIRED | LEGACY. */
    @GetMapping("/api/loginInfo/list")
    @ResponseBody
    public ResponseEntity<?> list(@RequestParam(required = false) String empKey,
            @RequestParam(required = false) String fromDate,
            @RequestParam(required = false) String toDate,
            @RequestParam(required = false) String ip,
            @RequestParam(required = false) String status) {
        try {
            List<LoginInfoDto> list = service.getLoginInfoList(empKey, fromDate, toDate, ip, status);
            return ResponseEntity.ok(list);
        } catch (BusinessException e) {
            return ResponseEntity.internalServerError().body(error(e));
        }
    }

    /** Thông tin phiên + các thao tác trong phiên. */
    @GetMapping("/api/loginInfo/actions")
    @ResponseBody
    public ResponseEntity<?> actions(@RequestParam Long loginNo) {
        try {
            LoginInfoDto session = service.getLoginInfo(loginNo);
            if (session == null) {
                Map<String, Object> body = new HashMap<>();
                body.put("success", false);
                body.put("messageKey", "lgi.msg.sessionNotFound");
                body.put("message", "Không tìm thấy phiên đăng nhập.");
                return ResponseEntity.status(404).body(body);
            }
            List<UserActionLogDto> actions = service.getActionLogList(loginNo);
            Map<String, Object> body = new HashMap<>();
            body.put("session", session);
            body.put("actions", actions);
            return ResponseEntity.ok(body);
        } catch (BusinessException e) {
            return ResponseEntity.internalServerError().body(error(e));
        }
    }

    private Map<String, Object> error(BusinessException e) {
        log.error("LoginInfoController lỗi: {}", e.getMessage());
        Map<String, Object> body = new HashMap<>();
        body.put("success", false);
        body.put("messageKey", "common.loadError");
        body.put("message", e.getMessage());
        return body;
    }
}
