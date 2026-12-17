package com.ait.sy.systemParam.dto;

import javax.validation.constraints.Size;

import lombok.Data;

/**
 * Kiểm tra kết nối với giá trị đang nhập trên màn hình (chưa cần lưu).
 * Máy quẹt thẻ: url/username/password (password trống = dùng mật khẩu đã lưu hoặc đang chạy).
 * Endpoint Cleverse/URL: chỉ url.
 */
@Data
public class ConnectionTestRequest {
    @Size(max = 1000)
    private String url;
    @Size(max = 200)
    private String username;
    @Size(max = 200)
    private String password;
}
