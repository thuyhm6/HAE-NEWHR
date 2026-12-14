package com.ait.sy.dashboard.dto;

import lombok.Data;

/** Lịch "Nội dung trao đổi" (HR_MEETINGROOM) - port từ select "viewNoticeMeeting" (sqlLogin.xml) dự án cũ. */
@Data
public class DashboardMeetingDto {
    private String roomNo;
    /** Ngày họp dạng DD/MM/YYYY. */
    private String roomDate;
}
