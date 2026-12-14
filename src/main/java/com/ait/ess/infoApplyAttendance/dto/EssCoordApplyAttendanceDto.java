package com.ait.ess.infoApplyAttendance.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Tra cứu chấm công cho người phụ trách - port select "getCoordLeaveInfoList"
 * (sqlInfoApplyLeave.xml) dự án cũ.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class EssCoordApplyAttendanceDto {
    // Dữ liệu từ SQL
    private String empId;
    private String localName;
    private String itemNo;
    private String deptName;
    private String shiftName;
    private String shiftTime;
    private String nightWorkHours;
    private String postGradeNo;
    private String postGradeName;
    private String itemName;
    private String arDateStr;
    private String fromDate;
    private String toTime;
    private String quantity;
    private String unit;
    private String remark;
    private String statusName;
    private String lockYn;

    // Tham số tìm kiếm (ngày dạng yyyy/MM/dd, danh sách nhiều giá trị dạng a,b,c)
    private String keyword;
    private String startDate;
    private String endDate;
    private String deptNos;
    private String shiftNo;
    private String itemNos;
    private String postFamilies;
    private String empTypeCode;
    private String empOffice;
}
