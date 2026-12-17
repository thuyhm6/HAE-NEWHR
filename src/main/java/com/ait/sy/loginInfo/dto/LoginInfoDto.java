package com.ait.sy.loginInfo.dto;

import lombok.Data;

/**
 * Một phiên đăng nhập (SY_LOGIN_INFO) - port từ select "getLoginInfoList" (sqlLoginInfo.xml) dự án cũ,
 * bổ sung thông tin phiên (đăng xuất, thao tác cuối, số thao tác) của dự án mới.
 */
@Data
public class LoginInfoDto {
    private Long loginNo;
    private String personId;
    private String empId;
    private String empName;
    private String deptName;
    private String cpnyName;
    private String ip;
    /** DD/MM/YYYY HH24:MI:SS */
    private String loginDate;
    private String lastAccessDate;
    private String logoutDate;
    /** LOGOUT | LOCK | TIMEOUT */
    private String logoutType;
    /** ONLINE | ENDED | EXPIRED | LEGACY (đăng nhập từ hệ thống cũ, không có nhật ký) */
    private String sessionStatus;
    /** Thời lượng phiên (phút) */
    private Long durationMinutes;
    private Long actionCount;
    private String userAgent;
}
