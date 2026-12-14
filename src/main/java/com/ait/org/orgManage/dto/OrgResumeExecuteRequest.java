package com.ait.org.orgManage.dto;

import javax.validation.constraints.NotBlank;
import javax.validation.constraints.Pattern;

import lombok.Data;

/** Thực hiện 1 bước quy trình thay đổi tổ chức - port từ "executeResumeProcess" (mỗi lần chỉ 1 bước). */
@Data
public class OrgResumeExecuteRequest {
    @NotBlank
    private String resumeNo;
    @NotBlank
    @Pattern(regexp = "copyOrg|scfl|sczz|qdzz")
    private String type;
}
