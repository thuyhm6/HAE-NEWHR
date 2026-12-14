package com.ait.sy.dashboard.dto;

import lombok.Data;

/**
 * Dòng SY_AFFIRM_EMAIL trên trang chủ - dùng chung cho 3 tab "TT phê duyệt" / "Chưa duyệt" /
 * "Thông báo" (select "viewNotAffirm", "viewApprovalInfo", "viewNoticeedEmail" sqlLogin.xml cũ).
 */
@Data
public class DashboardAffirmDto {
    private String seq;
    private String affirmType;
    private String applyNo;
    private String applyType;
    private String applyPersonId;
    private String affirmPersonId;
    private String title;
    private String affirmLevel;
    private String affirmFlag;
    private String affirmUrl;
    private String applyFlag;
    private String applyTypeCode;
    private String applyPersonInfo;
    private String applyAffirmFlag;
    private String updateDate;
    private String activity;
    /** 0 = chưa đọc (hiển thị xanh đậm), 1 = đã đọc. */
    private String readFlag;
}
