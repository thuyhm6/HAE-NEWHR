package com.ait.ess.viewDept.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ManageEvsResultEmpDto {
    private String empId;
    private String localName;
    private String deptNo;
    private String deptName;
    private String evsYear;
    /** Nửa năm đầu */
    private String evsMonth6;
    /** Nửa năm sau */
    private String evsMonth12;
    /** Đánh giá thành tích năm */
    private String evsYearEv;
    /** Năng lực */
    private String evsMonth13;

    // Tham số tìm kiếm
    private String keyword;
    private String year;
    private String empOffice;
}
