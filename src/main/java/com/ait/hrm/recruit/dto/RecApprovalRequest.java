package com.ait.hrm.recruit.dto;

import java.util.List;

import javax.validation.Valid;
import javax.validation.constraints.NotEmpty;
import javax.validation.constraints.Pattern;
import javax.validation.constraints.Size;

import lombok.Data;

/**
 * Duyệt / từ chối - dùng cho 2 trang:
 * <ul>
 *   <li>interviewProcess: người phỏng vấn cho điểm + ý kiến (REC_AFFIRM)</li>
 *   <li>recHrConfirm: nhân sự xác nhận cuối (REC_INTERVIEW.FINAL_CONFIRM)</li>
 * </ul>
 */
@Data
public class RecApprovalRequest {

    /** 1 = duyệt, 2 = từ chối (affirmFlag bản cũ). */
    @Pattern(regexp = "[12]")
    private String affirmFlag;

    @NotEmpty
    @Valid
    private List<Item> items;

    @Data
    public static class Item {
        private String recInterviewNo;
        private String recAffirmNo;
        private String recEmployeeNo;
        @Size(max = 200)
        private String score;
        /** Ý kiến phỏng vấn (interviewProcess) hoặc ghi chú nhân sự (recHrConfirm). */
        @Size(max = 200)
        private String remark;
    }
}
