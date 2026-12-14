package com.ait.sy.notice.dto;

import javax.validation.constraints.NotBlank;
import javax.validation.constraints.Pattern;
import javax.validation.constraints.Size;

import lombok.Data;

/** Thêm / sửa thông báo - thay form addNoticeInfoView.jsp / updateNoticeInfoView.jsp bản cũ. */
@Data
public class SyNoticeSaveRequest {
    /** Rỗng = thêm mới, có giá trị = sửa. */
    private String id;

    @NotBlank(message = "Tiêu đề không được để trống")
    @Size(max = 200, message = "Tiêu đề không được vượt quá 200 ký tự")
    private String title;

    private String content;

    @NotBlank(message = "Ngày bắt đầu không được để trống")
    @Pattern(regexp = "\\d{2}/\\d{2}/\\d{4}", message = "Ngày bắt đầu phải có dạng DD/MM/YYYY")
    private String fromDate;

    @NotBlank(message = "Ngày kết thúc không được để trống")
    @Pattern(regexp = "\\d{2}/\\d{2}/\\d{4}", message = "Ngày kết thúc phải có dạng DD/MM/YYYY")
    private String toDate;

    @NotBlank(message = "Thứ tự không được để trống")
    @Pattern(regexp = "-?\\d{1,9}", message = "Thứ tự phải là số nguyên")
    private String orderNo;
}
