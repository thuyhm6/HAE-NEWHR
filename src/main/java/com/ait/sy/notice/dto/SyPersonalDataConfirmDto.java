package com.ait.sy.notice.dto;

import lombok.Data;

/**
 * Xác nhận đồng ý xử lý dữ liệu cá nhân - port từ select "getPersonalDataConfirmList" /
 * "getPersonalDataConfirmDetail" (sqlNoticeInfo.xml) dự án cũ.
 */
@Data
public class SyPersonalDataConfirmDto {
    private String personId;
    private String empId;
    private String localName;
    private String positionName;
    private String team;
    private String part;
    private String cell;
    /** DD/MM/YYYY HH24:MI */
    private String confirmDate;
    private String ip;
}
