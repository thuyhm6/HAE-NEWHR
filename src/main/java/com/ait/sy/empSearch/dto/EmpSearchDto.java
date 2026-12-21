package com.ait.sy.empSearch.dto;

import lombok.Data;

/** Một dòng trong popup tìm nhân viên dùng chung (Mã nhân viên/Họ tên). */
@Data
public class EmpSearchDto {
    private String personId;
    private String empId;
    private String localName;
    private String deptNo;
    private String deptName;
    private String positionName;
    private String postGradeName;
    /** EMP_OFFICE: 15119 = đang làm, 15120 = nghỉ việc. */
    private String empOffice;
    private String statusName;
}
