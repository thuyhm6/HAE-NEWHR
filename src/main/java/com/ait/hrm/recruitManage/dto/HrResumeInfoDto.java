package com.ait.hrm.recruitManage.dto;

import lombok.Data;

/**
 * Tổng hợp quyết định (HR_RECRUIT_REGISTER_INFO) - màn hình viewResumeList.
 * Vừa là điều kiện tìm kiếm (startDate, endDate, registerType, activity) vừa là dòng kết quả.
 */
@Data
public class HrResumeInfoDto {

    private String seq;
    private String registerType;
    private String registerTypeName;
    /** Ngày hiệu lực (DD/MM/YYYY). */
    private String registerDate;
    /** Ngày đăng ký (DD/MM/YYYY) - hệ thống tự sinh khi thêm mới. */
    private String registerInfo;
    /** Mã tự động xử lý - 'HA' || GET_RESUME_NO(...). */
    private String registerCode;
    /** 0: In Progress, 1: Action Completed, 2: đã xoá. */
    private String activity;
    private String activityName;
    private String remark;

    // ── Điều kiện tìm kiếm ──
    private String startDate;
    private String endDate;
}
