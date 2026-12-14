package com.ait.sy.notice.dto;

import lombok.Data;

/** File đính kèm thông báo - port từ select "getEssFileList" (sqlInfoApplyLeave.xml) dự án cũ. */
@Data
public class SyNoticeFileDto {
    private String fileNo;
    private String fileUrl;
    private String fileName;
}
