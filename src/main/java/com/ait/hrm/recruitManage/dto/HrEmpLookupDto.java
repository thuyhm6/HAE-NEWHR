package com.ait.hrm.recruitManage.dto;

import lombok.Data;

/** Kết quả tra cứu nhân viên (thay popup viewEmpInfoListTanchu của dự án cũ). */
@Data
public class HrEmpLookupDto {

    private String personId;
    private String empId;
    private String localName;
    private String deptName;
    private String postGradeNoName;
    private String empOfficeName;
}
