package com.ait.sy.dashboard.dto;

import lombok.Data;

import java.util.ArrayList;
import java.util.List;

/**
 * Toàn bộ dữ liệu trang chủ ESS - tương đương các thuộc tính modelMap mà
 * LoginCtroller#loginHomePartner (dự án cũ) đẩy sang login/main_partner.jsp.
 */
@Data
public class DashboardHomeDto {
    /** Nhóm quyền đang xem: MyHome (mặc định) | Administrator | Coordinator | Management. */
    private String roleGroup;
    private List<DashboardNoticeDto> noticeList = new ArrayList<>();
    private List<DashboardBirthdayDto> birthdayList = new ArrayList<>();
    /** Đơn của tôi chưa duyệt xong (viewNotAffirm). */
    private List<DashboardAffirmDto> notAffirmList = new ArrayList<>();
    /** Đơn chờ tôi duyệt (viewApprovalEmail). */
    private List<DashboardAffirmDto> approvalList = new ArrayList<>();
    /** Đơn thông báo / đề xuất gửi tôi (viewNoticeedEmail). */
    private List<DashboardAffirmDto> noticeedList = new ArrayList<>();
    private List<DashboardMeetingDto> meetingList = new ArrayList<>();
    /** Tình hình chấm công - nội dung tùy nhóm quyền. */
    private List<DashboardAttendanceExDto> attendanceExList = new ArrayList<>();
    /** Management: tổng nghỉ phép hôm qua (viewAttendanceManagement). */
    private List<DashboardAttendanceExDto> attendanceManageList = new ArrayList<>();
    /** Management: tổng tăng ca hôm qua (viewOTManagement). */
    private List<DashboardAttendanceExDto> otManageList = new ArrayList<>();
}
