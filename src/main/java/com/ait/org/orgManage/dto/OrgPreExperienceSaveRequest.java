package com.ait.org.orgManage.dto;

import java.util.List;

import javax.validation.Valid;
import javax.validation.constraints.NotBlank;
import javax.validation.constraints.NotEmpty;

import lombok.Data;

/** Lưu các quyết định dự kiến đã chọn (kèm phòng ban "Hiện tại") vào phiên bản - port từ "addPreExperirnceInsideInfo". */
@Data
public class OrgPreExperienceSaveRequest {
    @NotBlank
    private String resumeNo;
    @NotEmpty
    @Valid
    private List<Item> items;

    @Data
    public static class Item {
        @NotBlank
        private String seq;
        private String deptNo;
    }
}
