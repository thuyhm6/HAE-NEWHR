package com.ait.sy.dashboard.dto;

import lombok.Data;

import java.util.List;

/**
 * Thông báo trên trang chủ ESS - port từ select "getNoticeList" / "getNoticeInfoById"
 * (sqlLogin.xml / sqlNoticeInfo.xml) dự án cũ.
 */
@Data
public class DashboardNoticeDto {
    private String id;
    private String title;
    private String content;
    private String orderNo;
    private String fromDate;
    private String toDate;
    /** COLOR_FLAG = '1' thì tiêu đề hiển thị màu đỏ (viewNotice.jsp cũ). */
    private String colorFlag;
    /** File đính kèm (ESS_FILE, APPLY_TYPE = 'notice') - chỉ nạp khi xem chi tiết. */
    private List<DashboardNoticeFileDto> fileList;
}
