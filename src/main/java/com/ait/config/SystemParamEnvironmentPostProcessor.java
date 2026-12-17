package com.ait.config;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;

import org.apache.commons.logging.Log;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.env.EnvironmentPostProcessor;
import org.springframework.boot.logging.DeferredLogFactory;
import org.springframework.core.Ordered;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.MapPropertySource;

/**
 * Nạp tham số hệ thống từ bảng SY_SYSTEM_PARAM (màn hình /sys/essParam/viewEssParamList) vào Spring Environment
 * NGAY KHI KHỞI ĐỘNG, trước khi tạo bean - nên mọi chỗ đang dùng {@code @Value("${...}")},
 * {@code @Scheduled(cron = "${...}")}, {@code @ConditionalOnProperty} tự nhận giá trị mới sau khi khởi động lại.
 * <ul>
 * <li>Chỉ lấy dòng USE_YN = 'Y' và PARAM_VALUE khác NULL; dòng NULL = giữ application.properties / biến môi trường.</li>
 * <li>Property source đặt ĐẦU danh sách -> giá trị trên màn hình ghi đè cả biến môi trường/JVM option.</li>
 * <li>Đọc bằng JDBC thuần (chưa có DataSource bean), dùng lại spring.datasource.*; lỗi (DB chưa sẵn sàng,
 * chưa chạy script tạo bảng...) chỉ ghi cảnh báo, ứng dụng vẫn khởi động với cấu hình file.</li>
 * <li>Tắt hẳn bằng {@code system-param.db.enabled=false} (JVM option / biến môi trường SYSTEM_PARAM_DB_ENABLED).</li>
 * </ul>
 * Đăng ký trong META-INF/spring.factories.
 */
public class SystemParamEnvironmentPostProcessor implements EnvironmentPostProcessor, Ordered {

    /** Tên property source - SystemParamServiceImpl đọc lại để biết giá trị đang áp dụng lấy từ DB. */
    public static final String PROPERTY_SOURCE_NAME = "sySystemParam";

    private static final String SQL = "SELECT PARAM_KEY, PARAM_VALUE FROM SY_SYSTEM_PARAM "
            + "WHERE USE_YN = 'Y' AND PARAM_VALUE IS NOT NULL";

    private final Log log;

    public SystemParamEnvironmentPostProcessor(DeferredLogFactory logFactory) {
        this.log = logFactory.getLog(SystemParamEnvironmentPostProcessor.class);
    }

    @Override
    public int getOrder() {
        // Sau ConfigDataEnvironmentPostProcessor (đã nạp application*.properties) để đọc được spring.datasource.*
        return Ordered.LOWEST_PRECEDENCE;
    }

    @Override
    public void postProcessEnvironment(ConfigurableEnvironment environment, SpringApplication application) {
        if (environment.getPropertySources().contains(PROPERTY_SOURCE_NAME)) {
            return;
        }
        Map<String, Object> values = new LinkedHashMap<>();
        if (environment.getProperty("system-param.db.enabled", Boolean.class, Boolean.TRUE)) {
            values.putAll(load(environment));
        } else {
            log.info("[SystemParam] system-param.db.enabled=false - bỏ qua tham số trong SY_SYSTEM_PARAM");
        }
        // Luôn đăng ký (kể cả rỗng) để màn hình phân biệt "đang chạy theo DB" hay "theo file".
        environment.getPropertySources().addFirst(
                new MapPropertySource(PROPERTY_SOURCE_NAME, Collections.unmodifiableMap(values)));
    }

    private Map<String, Object> load(ConfigurableEnvironment env) {
        Map<String, Object> values = new LinkedHashMap<>();
        String url = env.getProperty("spring.datasource.url");
        String username = env.getProperty("spring.datasource.username");
        String password = env.getProperty("spring.datasource.password");
        String driver = env.getProperty("spring.datasource.driver-class-name", "oracle.jdbc.OracleDriver");
        if (url == null || url.isEmpty() || "CHANGE_ME".equals(username)) {
            log.warn("[SystemParam] Chưa cấu hình spring.datasource.* - bỏ qua SY_SYSTEM_PARAM");
            return values;
        }
        try {
            Class.forName(driver);
            DriverManager.setLoginTimeout(15);
            try (Connection conn = DriverManager.getConnection(url, username, password);
                    PreparedStatement ps = conn.prepareStatement(SQL)) {
                ps.setQueryTimeout(15);
                try (ResultSet rs = ps.executeQuery()) {
                    while (rs.next()) {
                        String key = rs.getString(1);
                        String value = rs.getString(2);
                        if (key != null && !key.trim().isEmpty() && value != null) {
                            values.put(key.trim(), value);
                        }
                    }
                }
            }
            log.info("[SystemParam] Đã nạp " + values.size() + " tham số từ SY_SYSTEM_PARAM: " + values.keySet());
        } catch (Exception e) {
            log.warn("[SystemParam] Không đọc được SY_SYSTEM_PARAM, dùng cấu hình file/biến môi trường: "
                    + e.getMessage());
        }
        return values;
    }
}
