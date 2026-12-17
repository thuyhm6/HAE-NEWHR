package com.ait.sy.loginInfo.dto;

import java.util.Date;

import lombok.Data;

/** Bản ghi thao tác chờ ghi xuống SY_USER_ACTION_LOG (tạo ở UserActionLogInterceptor, ghi theo lô ở UserActionLogWriter). */
@Data
public class UserActionLogEntry {
    private Long loginNo;
    private String sessionId;
    private String personId;
    private Date actionDate;
    private String pageUrl;
    private String requestUri;
    private String httpMethod;
    private String actionType;
    private String queryString;
    private Integer statusCode;
    private Long durationMs;
    private String ip;
    private String errorMsg;
}
