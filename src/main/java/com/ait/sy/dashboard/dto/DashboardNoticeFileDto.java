package com.ait.sy.dashboard.dto;

import lombok.Data;

/** File đính kèm của thông báo - port từ select "getEssFileList" (sqlInfoApplyLeave.xml) dự án cũ. */
@Data
public class DashboardNoticeFileDto {
    private String fileNo;
    private String fileUrl;
    private String fileName;
}
