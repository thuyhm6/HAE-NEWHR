package com.ait.sy.loginInfo.service;

import java.util.List;

import javax.servlet.http.HttpSession;

import com.ait.exception.BusinessException;
import com.ait.sy.loginInfo.dto.LoginInfoDto;
import com.ait.sy.loginInfo.dto.UserActionLogDto;

/** Quản lý thông tin đăng nhập + nhật ký thao tác (/sys/rightsManagement/viewLoginInfo). */
public interface LoginInfoService {

    List<LoginInfoDto> getLoginInfoList(String empKey, String fromDate, String toDate, String ip, String status)
            throws BusinessException;

    LoginInfoDto getLoginInfo(Long loginNo) throws BusinessException;

    List<UserActionLogDto> getActionLogList(Long loginNo) throws BusinessException;

    /**
     * Ghi SY_LOGIN_INFO khi đăng nhập thành công và lưu NO vào session ({@code loginInfoNo}).
     * Không bao giờ ném lỗi (lỗi ghi log không được làm hỏng đăng nhập).
     */
    void recordLogin(HttpSession session, String personId, String ip, String userAgent);

    /** Ghi thời điểm/kiểu kết thúc phiên (LOGOUT | LOCK | TIMEOUT). Không ném lỗi. */
    void recordLogout(Long loginNo, String logoutType);
}
