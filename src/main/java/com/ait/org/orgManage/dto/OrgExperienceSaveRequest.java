package com.ait.org.orgManage.dto;

import javax.validation.constraints.NotBlank;
import javax.validation.constraints.Size;

import lombok.Data;

/** Lưu thông tin "Sau" của 1 quyết định nội bộ - port từ "addOrgExperirnceInsideInfo". */
@Data
public class OrgExperienceSaveRequest {
    /** Phiên bản của dòng - dùng để chặn sửa khi phiên bản đã xác nhận. */
    private String resumeNo;
    @NotBlank
    private String seq;
    private String deptNo;
    private String experienceType;
    private String costCenter;
    @Size(max = 500)
    private String remark;
}
