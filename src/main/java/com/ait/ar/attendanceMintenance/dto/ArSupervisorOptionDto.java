package com.ait.ar.attendanceMintenance.dto;

import lombok.Data;

/** Một dòng danh sách NV chấm công (port select "getArSupervisorList" - sqlArDetailCalulate.xml). */
@Data
public class ArSupervisorOptionDto {
    private String supervisorId;
    private String empId;
    private String localName;
    private String deptName;
    /** 'Y' nếu là người đăng nhập hiện tại (dự án cũ chọn mặc định). */
    private String selfFlag;
}
