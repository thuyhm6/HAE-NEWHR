package com.ait.org.orgManage.dto;

import java.util.List;

import javax.validation.Valid;
import javax.validation.constraints.NotBlank;
import javax.validation.constraints.NotEmpty;

import lombok.Data;

/** Lưu trưởng bộ phận + kiêm nhiệm cho toàn bộ dòng đang hiển thị - port từ "saveDeptManager". */
@Data
public class OrgDeptManagerSaveRequest {
    @NotBlank
    private String resumeNo;
    @NotEmpty
    @Valid
    private List<Item> items;

    @Data
    public static class Item {
        @NotBlank
        private String deptNo;
        /** PERSON_ID trưởng bộ phận; rỗng = Vacancy. */
        private String managerPersonId;
        /** '1' = kiêm nhiệm, '0' = không. */
        private String isPartTime;
    }
}
