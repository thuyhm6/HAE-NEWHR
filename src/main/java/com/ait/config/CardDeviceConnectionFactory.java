package com.ait.config;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Tạo kết nối tới máy chủ quẹt thẻ (SQL Server WISENET ACS – DB WACS).
 * Port từ ConnBean.getConn() dự án cũ (Hanwha_HAE/src/com/ait/mac/conn/ConnBean.java).
 * Cấu hình đọc từ application.properties (card.device.*), có thể override bằng biến môi trường
 * CARD_DEVICE_URL / CARD_DEVICE_USERNAME / CARD_DEVICE_PASSWORD theo từng server.
 */
@Component
public class CardDeviceConnectionFactory {

    private static final Logger log = LoggerFactory.getLogger(CardDeviceConnectionFactory.class);

    @Value("${card.device.driver:com.microsoft.sqlserver.jdbc.SQLServerDriver}")
    private String driver;

    @Value("${card.device.url}")
    private String url;

    @Value("${card.device.username}")
    private String username;

    @Value("${card.device.password}")
    private String password;

    /**
     * Mở kết nối mới (caller tự đóng bằng try-with-resources).
     *
     * @throws ClassNotFoundException không có driver SQL Server
     * @throws SQLException           không kết nối được máy chủ quẹt thẻ
     */
    public Connection getConnection() throws ClassNotFoundException, SQLException {
        Class.forName(driver);
        try {
            return DriverManager.getConnection(url, username, password);
        } catch (SQLException e) {
            log.error("[CardDevice] Không kết nối được máy chủ quẹt thẻ, url={}", url, e);
            throw e;
        }
    }
}
