package com.ait.sy.notice.dto;

import java.util.List;

import lombok.Data;

/**
 * Thông báo (NOTICE_INFO) - port từ select "getNoticeInfo" / "getNoticeInfo1" / "getNoticeInfoById"
 * (sqlNoticeInfo.xml) dự án cũ.
 */
@Data
public class SyNoticeDto {
    private String id;
    private String title;
    /** Nội dung đầy đủ (chỉ trả khi xem chi tiết / sửa). */
    private String content;
    /** Nội dung rút gọn 30 ký tự + "...." hiển thị trên lưới (NoticeManageSer#printClob bản cũ). */
    private String contentShort;
    private String orderNo;
    private String fromDate;
    private String toDate;
    private String cpnyId;
    /** Cột "Pháp nhân": super user thấy CPNY_ID của thông báo, người khác thấy công ty đăng nhập. */
    private String legalPerson;
    /** COLOR_FLAG = '1' thì tiêu đề hiển thị màu đỏ. */
    private String colorFlag;
    private String activity;
    /** File đính kèm (ESS_FILE, APPLY_TYPE = 'notice') - chỉ nạp khi xem chi tiết. */
    private List<SyNoticeFileDto> fileList;
}
