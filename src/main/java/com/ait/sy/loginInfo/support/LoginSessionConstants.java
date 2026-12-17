package com.ait.sy.loginInfo.support;

/** Tên attribute session / header dùng cho ghi nhận phiên đăng nhập và nhật ký thao tác. */
public final class LoginSessionConstants {

    /** SY_LOGIN_INFO.NO của phiên hiện tại (Long) - set ở AuthController#establishSession. */
    public static final String ATTR_LOGIN_NO = "loginInfoNo";

    /** Kiểu kết thúc phiên do người dùng chủ động (LOGOUT | LOCK) - set trước session.invalidate(). */
    public static final String ATTR_LOGOUT_TYPE = "loginInfoLogoutType";

    /** Header Angular gửi kèm: đường dẫn màn hình đang mở (router.url, không có ?query). */
    public static final String HEADER_PAGE_URL = "X-Page-Url";

    public static final String LOGOUT_TYPE_LOGOUT = "LOGOUT";
    public static final String LOGOUT_TYPE_LOCK = "LOCK";
    public static final String LOGOUT_TYPE_TIMEOUT = "TIMEOUT";

    private LoginSessionConstants() {
    }
}
