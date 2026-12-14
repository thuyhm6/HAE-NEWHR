package com.ait.hrm.recruit.dto;

import java.util.List;

import javax.validation.Valid;
import javax.validation.constraints.NotEmpty;
import javax.validation.constraints.Size;

import lombok.Data;

/**
 * Lưu lịch phỏng vấn + người phỏng vấn (InterviewScheduleCtroller#addRecAffirmInfo bản cũ).
 */
@Data
public class RecScheduleSaveRequest {

    /** Các ứng viên được chọn, kèm thời gian (dd/MM/yyyy HH:mm) và địa điểm phỏng vấn. */
    @NotEmpty
    @Valid
    private List<Candidate> candidates;

    /** PERSON_ID người phỏng vấn theo thứ tự cấp duyệt (tối đa 5 như form cũ). */
    @NotEmpty
    @Size(max = 5)
    private List<String> interviewerPersonIds;

    @Data
    public static class Candidate {
        private String recEmployeeNo;
        private String interviewTime;
        @Size(max = 200)
        private String interviewAddress;
    }
}
