package com.ait.sy.systemParam.service.impl;

import java.net.HttpURLConnection;
import java.net.URL;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.PropertySource;
import org.springframework.scheduling.support.CronExpression;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ait.config.SystemParamEnvironmentPostProcessor;
import com.ait.exception.BusinessException;
import com.ait.exception.ValidationException;
import com.ait.sy.systemParam.dto.ConnectionTestRequest;
import com.ait.sy.systemParam.dto.SystemParamDto;
import com.ait.sy.systemParam.dto.SystemParamSaveRequest;
import com.ait.sy.systemParam.mapper.SystemParamMapper;
import com.ait.sy.systemParam.service.SystemParamService;

@Service
public class SystemParamServiceImpl implements SystemParamService {

    private static final Logger log = LoggerFactory.getLogger(SystemParamServiceImpl.class);

    private static final String MASK = "******";
    private static final String CARD_PASSWORD_KEY = "card.device.password";
    private static final int TEST_TIMEOUT_SECONDS = 10;

    @Autowired
    private SystemParamMapper mapper;

    @Autowired
    private ConfigurableEnvironment environment;

    // ===================== Danh sách =====================

    @Override
    @Transactional(readOnly = true)
    public List<SystemParamDto> getSystemParamList(String paramGroup) throws BusinessException {
        log.info("getSystemParamList group={}", paramGroup);
        try {
            List<SystemParamDto> list = mapper.selectSystemParamList(paramGroup);
            PropertySource<?> dbSource = environment.getPropertySources()
                    .get(SystemParamEnvironmentPostProcessor.PROPERTY_SOURCE_NAME);
            for (SystemParamDto p : list) {
                fillRuntimeInfo(p, dbSource);
            }
            return list;
        } catch (Exception e) {
            log.error("Lỗi tải danh sách tham số hệ thống", e);
            throw new BusinessException("common.loadError", "Lỗi tải danh sách tham số hệ thống", e);
        }
    }

    /** Giá trị đang chạy + nguồn, giá trị file, cờ chờ khởi động lại; ẩn giá trị bí mật. */
    private void fillRuntimeInfo(SystemParamDto p, PropertySource<?> dbSource) {
        String key = p.getParamKey();
        boolean secret = "Y".equals(p.getIsSecret());
        p.setHasValue(p.getParamValue() != null && !p.getParamValue().isEmpty());

        String running = safeGetProperty(key);
        p.setRunningValue(secret && running != null && !running.isEmpty() ? MASK : running);
        p.setRunningSource(resolveSource(key));

        String file = resolveFileValue(key);
        p.setFileValue(secret && file != null && !file.isEmpty() ? MASK : file);

        Object loaded = dbSource != null ? dbSource.getProperty(key) : null;
        String saved = "Y".equals(p.getUseYn()) && p.getParamValue() != null ? p.getParamValue() : null;
        p.setPendingRestart(!Objects.equals(loaded != null ? loaded.toString() : null, saved));

        if (secret) {
            p.setParamValue(null);
        }
    }

    private String safeGetProperty(String key) {
        try {
            return environment.getProperty(key);
        } catch (Exception e) {
            return null; // placeholder không giải được
        }
    }

    private String resolveSource(String key) {
        for (PropertySource<?> ps : environment.getPropertySources()) {
            if (!ps.containsProperty(key)) {
                continue;
            }
            String name = ps.getName();
            if (SystemParamEnvironmentPostProcessor.PROPERTY_SOURCE_NAME.equals(name)) {
                return "DB";
            }
            if ("systemEnvironment".equals(name)) {
                return "ENV";
            }
            if ("systemProperties".equals(name) || name.contains("servlet") || name.contains("jndi")) {
                return "JVM";
            }
            return "FILE";
        }
        return "CODE";
    }

    /** Giá trị nếu không có tham số DB: nguồn đầu tiên khác DB (placeholder ${ENV:default} đã giải). */
    private String resolveFileValue(String key) {
        for (PropertySource<?> ps : environment.getPropertySources()) {
            if (SystemParamEnvironmentPostProcessor.PROPERTY_SOURCE_NAME.equals(ps.getName())) {
                continue;
            }
            Object raw = ps.getProperty(key);
            if (raw != null) {
                try {
                    return environment.resolvePlaceholders(raw.toString());
                } catch (Exception e) {
                    return raw.toString();
                }
            }
        }
        return null;
    }

    // ===================== Lưu =====================

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int saveSystemParams(SystemParamSaveRequest request) throws ValidationException, BusinessException {
        log.info("saveSystemParams items={}", request.getItems() != null ? request.getItems().size() : 0);
        List<String> errors = new ArrayList<>();
        List<SystemParamSaveRequest.Item> valid = new ArrayList<>();
        try {
            for (SystemParamSaveRequest.Item item : request.getItems()) {
                SystemParamDto current = mapper.selectSystemParam(item.getParamKey());
                if (current == null) {
                    errors.add(item.getParamKey() + ": không tồn tại");
                    continue;
                }
                String value = item.getParamValue() == null ? null : item.getParamValue().trim();
                if (value != null && value.isEmpty()) {
                    value = null;
                }
                boolean secret = "Y".equals(current.getIsSecret());
                boolean updateValue = !secret || item.isSecretChanged();
                if (updateValue && value != null) {
                    String err = validateValue(current.getValueType(), value);
                    if (err != null) {
                        errors.add(current.getParamName() + " (" + current.getParamKey() + "): " + err);
                        continue;
                    }
                }
                item.setParamValue(value);
                item.setSecretChanged(updateValue);
                valid.add(item);
            }
        } catch (Exception e) {
            log.error("Lỗi kiểm tra tham số hệ thống", e);
            throw new BusinessException("alert.message.update_fail", "Lỗi kiểm tra tham số hệ thống", e);
        }
        if (!errors.isEmpty()) {
            throw new ValidationException("syp.msg.invalidValue", String.join("\n", errors));
        }
        try {
            int n = 0;
            for (SystemParamSaveRequest.Item item : valid) {
                n += mapper.updateSystemParam(item.getParamKey(), item.getParamValue(), item.getUseYn(),
                        item.isSecretChanged());
                // Không log giá trị (có thể là mật khẩu).
                log.info("Cập nhật tham số hệ thống key={}, useYn={}, updateValue={}", item.getParamKey(),
                        item.getUseYn(), item.isSecretChanged());
            }
            return n;
        } catch (Exception e) {
            log.error("Lỗi lưu tham số hệ thống", e);
            throw new BusinessException("alert.message.update_fail", "Lỗi lưu tham số hệ thống", e);
        }
    }

    /** null = hợp lệ; ngược lại trả mô tả lỗi. */
    static String validateValue(String type, String value) {
        if (type == null) {
            return null;
        }
        switch (type) {
            case "BOOLEAN":
                return "true".equals(value) || "false".equals(value) ? null : "chỉ nhận true/false";
            case "FLAG":
                return "0".equals(value) || "1".equals(value) ? null : "chỉ nhận 0/1";
            case "NUMBER":
                return value.matches("\\d{1,9}") ? null : "phải là số nguyên không âm";
            case "CRON":
                return "-".equals(value) || CronExpression.isValidExpression(value) ? null
                        : "biểu thức cron không hợp lệ (6 trường: giây phút giờ ngày tháng thứ)";
            case "URL":
                return value.matches("(?i)^https?://\\S+$") ? null : "phải bắt đầu bằng http:// hoặc https://";
            default:
                return null;
        }
    }

    // ===================== Kiểm tra kết nối =====================

    @Override
    public Map<String, Object> testCardConnection(ConnectionTestRequest request) {
        Map<String, Object> result = new HashMap<>();
        String url = trimToNull(request.getUrl());
        if (url == null) {
            url = safeGetProperty("card.device.url");
        }
        String username = trimToNull(request.getUsername());
        if (username == null) {
            username = safeGetProperty("card.device.username");
        }
        String password = request.getPassword();
        if (password == null || password.isEmpty()) {
            password = savedOrRunningCardPassword();
        }
        log.info("testCardConnection url={}, username={}", url, username);
        if (url == null || !url.toLowerCase().startsWith("jdbc:sqlserver:")) {
            result.put("success", false);
            result.put("messageKey", "syp.msg.cardUrlInvalid");
            result.put("message", "JDBC URL phải bắt đầu bằng jdbc:sqlserver:");
            return result;
        }
        try {
            Class.forName(environment.getProperty("card.device.driver",
                    "com.microsoft.sqlserver.jdbc.SQLServerDriver"));
            DriverManager.setLoginTimeout(TEST_TIMEOUT_SECONDS);
            try (Connection conn = DriverManager.getConnection(url, username, password);
                    Statement st = conn.createStatement()) {
                st.setQueryTimeout(TEST_TIMEOUT_SECONDS);
                st.execute("SELECT 1");
                String version = conn.getMetaData().getDatabaseProductName() + " "
                        + conn.getMetaData().getDatabaseProductVersion();
                result.put("success", true);
                result.put("messageKey", "syp.msg.connectOk");
                result.put("message", "Kết nối thành công: " + version);
            }
        } catch (Exception e) {
            log.warn("testCardConnection thất bại url={}: {}", url, e.getMessage());
            result.put("success", false);
            result.put("messageKey", "syp.msg.connectFail");
            result.put("message", "Kết nối thất bại: " + e.getMessage());
        }
        return result;
    }

    private String savedOrRunningCardPassword() {
        try {
            SystemParamDto saved = mapper.selectSystemParam(CARD_PASSWORD_KEY);
            if (saved != null && "Y".equals(saved.getUseYn()) && saved.getParamValue() != null) {
                return saved.getParamValue();
            }
        } catch (Exception e) {
            log.warn("Không đọc được mật khẩu máy quẹt thẻ đã lưu: {}", e.getMessage());
        }
        return safeGetProperty(CARD_PASSWORD_KEY);
    }

    @Override
    public Map<String, Object> testUrl(ConnectionTestRequest request) {
        Map<String, Object> result = new HashMap<>();
        String url = trimToNull(request.getUrl());
        log.info("testUrl url={}", url);
        if (url == null || validateValue("URL", url) != null) {
            result.put("success", false);
            result.put("messageKey", "syp.msg.urlInvalid");
            result.put("message", "URL phải bắt đầu bằng http:// hoặc https://");
            return result;
        }
        HttpURLConnection conn = null;
        try {
            conn = (HttpURLConnection) new URL(url).openConnection();
            conn.setConnectTimeout(TEST_TIMEOUT_SECONDS * 1000);
            conn.setReadTimeout(TEST_TIMEOUT_SECONDS * 1000);
            conn.setInstanceFollowRedirects(false);
            conn.setRequestMethod("GET");
            int code = conn.getResponseCode();
            // Endpoint SOAP thường trả 405/500 với GET - vẫn coi là truy cập được.
            result.put("success", true);
            result.put("messageKey", "syp.msg.connectOk");
            result.put("message", "Truy cập được endpoint (HTTP " + code + ")");
        } catch (Exception e) {
            log.warn("testUrl thất bại url={}: {}", url, e.getMessage());
            result.put("success", false);
            result.put("messageKey", "syp.msg.connectFail");
            result.put("message", "Không truy cập được: " + e.getClass().getSimpleName() + " - " + e.getMessage());
        } finally {
            if (conn != null) {
                conn.disconnect();
            }
        }
        return result;
    }

    private static String trimToNull(String s) {
        if (s == null) {
            return null;
        }
        String t = s.trim();
        return t.isEmpty() ? null : t;
    }
}
