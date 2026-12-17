package com.ait.sy.loginInfo.dto;

import lombok.Data;

/** Một thao tác của người dùng trong phiên (SY_USER_ACTION_LOG). */
@Data
public class UserActionLogDto {
    private Long logNo;
    /** DD/MM/YYYY HH24:MI:SS */
    private String actionDate;
    private String pageUrl;
    /** Tên menu (SY_MENU) ứng với pageUrl theo ngôn ngữ hiện tại; null nếu không phải menu. */
    private String pageName;
    private String requestUri;
    private String httpMethod;
    /** OPEN | VIEW | SAVE | DELETE | IMPORT | EXPORT | OTHER */
    private String actionType;
    private String queryString;
    private Integer statusCode;
    private Long durationMs;
    private String ip;
    private String errorMsg;
    /** Người thực hiện (khác người đăng nhập khi dùng chức năng Đổi người dùng ESS). */
    private String personId;
    private String actEmpId;
    private String actEmpName;
}
