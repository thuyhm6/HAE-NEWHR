package com.ait.sy.loginInfo.service.impl;

import java.util.List;

import javax.servlet.http.HttpSession;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ait.exception.BusinessException;
import com.ait.sy.loginInfo.dto.LoginInfoDto;
import com.ait.sy.loginInfo.dto.UserActionLogDto;
import com.ait.sy.loginInfo.mapper.LoginInfoMapper;
import com.ait.sy.loginInfo.service.LoginInfoService;
import com.ait.sy.loginInfo.support.LoginSessionConstants;

@Service
public class LoginInfoServiceImpl implements LoginInfoService {

    private static final Logger log = LoggerFactory.getLogger(LoginInfoServiceImpl.class);

    private static final int USER_AGENT_MAX = 500;

    @Autowired
    private LoginInfoMapper mapper;

    @Override
    @Transactional(readOnly = true)
    public List<LoginInfoDto> getLoginInfoList(String empKey, String fromDate, String toDate, String ip, String status)
            throws BusinessException {
        log.info("getLoginInfoList empKey={}, fromDate={}, toDate={}, ip={}, status={}", empKey, fromDate, toDate, ip,
                status);
        try {
            return mapper.selectLoginInfoList(trim(empKey), trim(fromDate), trim(toDate), trim(ip), trim(status));
        } catch (Exception e) {
            log.error("Lỗi tải danh sách thông tin đăng nhập", e);
            throw new BusinessException("common.loadError", "Lỗi tải danh sách thông tin đăng nhập", e);
        }
    }

    @Override
    @Transactional(readOnly = true)
    public LoginInfoDto getLoginInfo(Long loginNo) throws BusinessException {
        log.info("getLoginInfo loginNo={}", loginNo);
        try {
            return mapper.selectLoginInfo(loginNo);
        } catch (Exception e) {
            log.error("Lỗi tải phiên đăng nhập loginNo={}", loginNo, e);
            throw new BusinessException("common.loadError", "Lỗi tải phiên đăng nhập", e);
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<UserActionLogDto> getActionLogList(Long loginNo) throws BusinessException {
        log.info("getActionLogList loginNo={}", loginNo);
        try {
            return mapper.selectActionLogList(loginNo);
        } catch (Exception e) {
            log.error("Lỗi tải nhật ký thao tác loginNo={}", loginNo, e);
            throw new BusinessException("common.loadError", "Lỗi tải nhật ký thao tác", e);
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void recordLogin(HttpSession session, String personId, String ip, String userAgent) {
        try {
            Long loginNo = mapper.selectNextLoginNo();
            String agent = userAgent != null && userAgent.length() > USER_AGENT_MAX
                    ? userAgent.substring(0, USER_AGENT_MAX)
                    : userAgent;
            mapper.insertLoginInfo(loginNo, personId, ip, session.getId(), agent);
            session.setAttribute(LoginSessionConstants.ATTR_LOGIN_NO, loginNo);
            log.info("recordLogin personId={}, ip={}, loginNo={}", personId, ip, loginNo);
        } catch (Exception e) {
            // Chưa chạy script migration (thiếu cột/bảng) hoặc lỗi DB: không chặn đăng nhập.
            log.error("Không ghi được SY_LOGIN_INFO cho personId={}", personId, e);
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void recordLogout(Long loginNo, String logoutType) {
        if (loginNo == null) {
            return;
        }
        try {
            mapper.updateLogout(loginNo, logoutType);
            log.info("recordLogout loginNo={}, type={}", loginNo, logoutType);
        } catch (Exception e) {
            log.error("Không ghi được thời điểm kết thúc phiên loginNo={}", loginNo, e);
        }
    }

    private static String trim(String s) {
        return s == null ? null : s.trim();
    }
}
