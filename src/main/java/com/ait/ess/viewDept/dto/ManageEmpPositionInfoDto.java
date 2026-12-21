package com.ait.ess.viewDept.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Dòng danh sách + tham số tìm kiếm trang /ess/viewDept/ManageEmpPositionInfoList
 * (port từ select "ManageEmpPositionInfoList" - sqlDeptPer.xml dự án cũ).
 * Tham số tìm kiếm cũng dùng cho trang viewDeptPersonalInfoManageList.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class ManageEmpPositionInfoDto {
    // ===== Cột hiển thị =====
    private String personId;
    private String empId;
    private String localName;
    private String team;
    private String part;
    private String cell;
    private String workShiftName;
    private String workAsName;
    private String mainBusiness;
    private String positionName;
    private String rank;
    private String postFamily;
    private String degreeName;
    private String gender;
    private String dob;
    private String dateStarted;
    /** Ngày thăng chức gần nhất (GET_GRADE_STEP_OTHER ... 'START_TIME_MAX'). */
    private String startTimeMax;
    private String dateLeft;
    private String cellphone;
    private String email;
    private String address;
    private String managerEmpName;
    /** Ngày bắt đầu / kết thúc nghỉ tạm thời (đơn nghỉ 80000226 đã duyệt). */
    private String startDateLeft;
    private String endDateLeft;

    // ===== Cột chỉ dùng khi xuất Excel (forExport = true) =====
    private String englishName;
    /** Tên team đã bỏ chữ "Team". */
    private String teamShort;
    private String postGradeName;
    private String positionRank;
    private String promotionDay;
    /** Trường / chuyên ngành của trình độ cao nhất (file Education - 362). */
    private String institutionName;
    private String institutionNameEn;
    private String subject;
    private String subjectEn;

    // ===== Tham số tìm kiếm (tên field form bản cũ ghi trong comment) =====
    /** seach_DEPT_NO - phòng ban (gồm cấp dưới); rỗng = phạm vi quản lý của người đăng nhập. */
    private String deptNo;
    /** seach_KEY - mã NV / họ tên. */
    private String keyword;
    /** seach_EMP_TYPE_CODE. */
    private String empTypeCode;
    /** seach_EMP_OFFICE. */
    private String empOffice;
    /** DATE_FROM_STARTED / DATE_TO_STARTED - dạng YYYY/MM/DD. */
    private String dateFromStarted;
    private String dateToStarted;
    /** AT_THE_DATE - "Tại thời điểm", dạng YYYY/MM/DD. */
    private String atTheDate;
    /** NATIONALITY_CODE. */
    private String nationalityCode;
    /** true = lấy thêm các cột của file Excel. */
    private boolean forExport;
}
