package com.ait.sy.loginInfo.support;

import javax.servlet.http.HttpSession;
import javax.servlet.http.HttpSessionEvent;
import javax.servlet.http.HttpSessionListener;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import com.ait.sy.loginInfo.service.LoginInfoService;

/**
 * Ghi thời điểm kết thúc phiên vào SY_LOGIN_INFO khi session bị hủy:
 * logout/khóa màn hình (AuthController set loginInfoLogoutType trước invalidate) hoặc hết hạn (TIMEOUT).
 * Spring Boot tự đăng ký bean HttpSessionListener vào servlet context (cả khi chạy WAR trên JEUS/Tomcat).
 */
@Component
public class LoginSessionListener implements HttpSessionListener {

    private static final Logger log = LoggerFactory.getLogger(LoginSessionListener.class);

    @Autowired
    private LoginInfoService loginInfoService;

    @Override
    public void sessionDestroyed(HttpSessionEvent se) {
        try {
            HttpSession session = se.getSession();
            Object loginNo = session.getAttribute(LoginSessionConstants.ATTR_LOGIN_NO);
            if (!(loginNo instanceof Long)) {
                return;
            }
            Object type = session.getAttribute(LoginSessionConstants.ATTR_LOGOUT_TYPE);
            loginInfoService.recordLogout((Long) loginNo,
                    type != null ? type.toString() : LoginSessionConstants.LOGOUT_TYPE_TIMEOUT);
        } catch (Exception e) {
            log.warn("[LoginInfo] Không ghi được kết thúc phiên: {}", e.getMessage());
        }
    }
}
