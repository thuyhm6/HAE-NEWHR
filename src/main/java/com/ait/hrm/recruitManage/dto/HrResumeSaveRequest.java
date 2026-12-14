package com.ait.hrm.recruitManage.dto;

import lombok.Data;

import javax.validation.constraints.NotBlank;
import javax.validation.constraints.Size;

/** Body lưu Tổng hợp quyết định (viewResumeList) - seq rỗng: thêm mới, có seq: cập nhật. */
@Data
public class HrResumeSaveRequest {

    private String seq;

    private String registerType;

    @NotBlank(message = "registerDate is required")
    private String registerDate;

    @Size(max = 1000, message = "remark is too long")
    private String remark;
}
