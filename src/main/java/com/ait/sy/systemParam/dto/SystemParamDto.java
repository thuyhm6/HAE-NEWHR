package com.ait.sy.systemParam.dto;

import lombok.Data;

/** Một tham số hệ thống (SY_SYSTEM_PARAM) + giá trị đang áp dụng trong Environment. */
@Data
public class SystemParamDto {
    private String paramKey;
    /** CLEVERSE | APPROVAL | MAIL | CARD | LOG */
    private String paramGroup;
    private String paramName;
    /** Giá trị đã lưu (null với tham số bí mật - xem hasValue). */
    private String paramValue;
    /** TEXT | URL | NUMBER | BOOLEAN | FLAG | CRON | PASSWORD */
    private String valueType;
    /** Y = bí mật (mật khẩu), không trả giá trị về màn hình */
    private String isSecret;
    /** Y = áp dụng giá trị đã lưu */
    private String useYn;
    private String description;
    private Integer orderNo;
    /** DD/MM/YYYY HH24:MI */
    private String updateDate;
    private String updatedBy;
    private String updatedByName;

    // ===== Tính ở service (không có trong DB) =====
    /** Đã lưu giá trị (dùng cho tham số bí mật). */
    private boolean hasValue;
    /** Giá trị ứng dụng đang chạy (nạp lúc khởi động); "******" nếu bí mật. */
    private String runningValue;
    /** Nguồn giá trị đang chạy: DB | ENV | JVM | FILE | CODE (mặc định trong code) */
    private String runningSource;
    /** Giá trị sẽ dùng nếu bỏ trống trên màn hình (application.properties / biến môi trường). */
    private String fileValue;
    /** Giá trị đã lưu khác giá trị nạp lúc khởi động -> cần khởi động lại. */
    private boolean pendingRestart;
}
