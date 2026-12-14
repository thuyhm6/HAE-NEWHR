package com.ait.org.orgManage.dto;

import javax.validation.constraints.NotBlank;
import javax.validation.constraints.Size;

import lombok.Data;

/** Lưu (thêm mới khi seq rỗng / cập nhật) yêu cầu thay đổi tổ chức - port từ saveResumeInfo dự án cũ. */
@Data
public class OrgResumeSaveRequest {
    private String seq;

    @NotBlank(message = "NO is required")
    @Size(max = 50)
    private String no;

    /** Ngày thay đổi dạng DD/MM/YYYY (cột CHANGE_DATE là VARCHAR2). */
    @NotBlank(message = "CHANGE_DATE is required")
    private String changeDate;

    @NotBlank(message = "EXPERIENCE_TYPE is required")
    private String experienceType;

    @Size(max = 200)
    private String resumeName;

    @Size(max = 500)
    private String changeReason;

    @Size(max = 1000)
    private String remark;

    private String activity;
}
