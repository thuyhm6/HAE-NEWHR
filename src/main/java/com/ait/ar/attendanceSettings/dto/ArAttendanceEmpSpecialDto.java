package com.ait.ar.attendanceSettings.dto;

import lombok.Data;

/**
 * Phép thêm cho nhân viên (Nghỉ bổ sung đặc biệt - APPLY_TYPE_CODE = 29) - bảng AR_ATTENDANCE_EMP_SPECIAL.
 * Dùng cho cả kết quả danh sách và tham số tìm kiếm.
 */
@Data
public class ArAttendanceEmpSpecialDto {

    // Dữ liệu
    private String id;
    private String empId;
    private String personId;
    private String localName;
    private String postGradeNo;
    private String postGradeName;
    private String teamName;
    private String partName;
    private String cellName;
    /** dd/MM/yyyy */
    private String startDate;
    /** dd/MM/yyyy */
    private String endDate;
    private String allowDays;
    private String usedDays;

    // Tham số tìm kiếm
    private String searchEmpId;
    private String searchLocalName;
    private String searchPostGradeNo;

    // Phân trang
    private int start;
    private int length;
}
