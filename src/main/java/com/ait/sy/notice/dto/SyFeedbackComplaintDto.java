package com.ait.sy.notice.dto;

import lombok.Data;

/** Góp ý / khiếu nại (SY_FEEDBACK) - port từ select "getFeedbackList" / "getFeedbackById" (sqlNoticeInfo.xml). */
@Data
public class SyFeedbackComplaintDto {
    private String feedbackId;
    private String title;
    private String feedbackType;
    private String feedbackTypeName;
    private String content;
    private String createDate;
    private String createdBy;
    private String createdName;
}
