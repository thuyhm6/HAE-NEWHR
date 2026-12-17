package com.ait.sy.loginInfo.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Angular gọi khi chuyển màn hình (NavigationEnd) để nhật ký ghi nhận "Mở giao diện".
 * Việc ghi do UserActionLogInterceptor thực hiện (ACTION_TYPE = OPEN, PAGE_URL = tham số url),
 * endpoint chỉ trả 204.
 */
@RestController
public class UserActionController {

    @PostMapping("/api/user-action/page-view")
    public ResponseEntity<Void> pageView(@RequestParam(required = false) String url) {
        return ResponseEntity.noContent().build();
    }
}
