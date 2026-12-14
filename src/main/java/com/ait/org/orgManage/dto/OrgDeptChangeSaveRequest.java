package com.ait.org.orgManage.dto;

import java.util.List;

import javax.validation.Valid;
import javax.validation.constraints.NotBlank;
import javax.validation.constraints.NotEmpty;
import javax.validation.constraints.Size;

import lombok.Data;

/** Lưu ghi chú của lịch sử thay đổi phòng ban - port từ "saveOrgChangeInfo". */
@Data
public class OrgDeptChangeSaveRequest {
    /** Phiên bản đang xem - dùng để chặn lưu khi phiên bản đã xác nhận. */
    private String resumeNo;
    @NotEmpty
    @Valid
    private List<Item> items;

    @Data
    public static class Item {
        @NotBlank
        private String seq;
        @Size(max = 500)
        private String remark;
    }
}
