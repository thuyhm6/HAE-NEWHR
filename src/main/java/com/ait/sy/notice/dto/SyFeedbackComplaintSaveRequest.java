package com.ait.sy.notice.dto;

import javax.validation.constraints.NotBlank;
import javax.validation.constraints.Size;

import lombok.Data;

/** Gửi góp ý / khiếu nại - thay submitFeedback() trong viewFeedbackComplaints.jsp bản cũ. */
@Data
public class SyFeedbackComplaintSaveRequest {
    @NotBlank(message = "Vui lòng chọn Loại góp ý/ khiếu nại")
    private String feedbackType;

    @NotBlank(message = "Vui lòng nhập Tiêu đề góp ý/ khiếu nại")
    @Size(max = 200, message = "Tiêu đề không được vượt quá 200 ký tự")
    private String title;

    @NotBlank(message = "Vui lòng nhập Chi tiết góp ý/ Khiếu nại")
    @Size(max = 4000, message = "Nội dung không được vượt quá 4000 ký tự")
    private String content;
}
