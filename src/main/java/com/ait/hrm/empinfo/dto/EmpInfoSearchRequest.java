package com.ait.hrm.empinfo.dto;

import lombok.Data;

/**
 * Điều kiện tra cứu cho nhóm trang "tìm kiếm thông tin nhân viên" /hrm/empinfo/*Search
 * (port EmpInfoCtroller#emergencyAddressSearch, #familySearch, #experienceSearch, #educationSearch, #bidSearch,
 * #gradeSearch, #addressSearch, #recognitionSearch, #punishmentSearch, #retireSearch dự án cũ).
 *
 * <p>Các trường mã nhiều giá trị (postFamily, gradeNo, ...) là chuỗi "a,b,c" (bản cũ ghép chuỗi
 * {@code IN ($X$)} - ở đây lọc bằng INSTR nên không còn nguy cơ SQL injection).
 * Ngày dạng DD/MM/YYYY; riêng học vấn (education) periodStart/periodEnd dạng MM/YYYY như bản cũ.</p>
 */
@Data
public class EmpInfoSearchRequest {

    /** Loại trang: emergencyAddress | family | experience | education | bid | grade | address | recognition | punishment | retire. */
    private String kind;

    // ----- Điều kiện chung (mọi trang) -----
    /** Mã NV / Họ tên (ô app-emp-search-input; bản cũ: PERSON_ID chọn qua popup). */
    private String keyword;
    private String deptNo;
    /** Y = gồm phòng ban cấp dưới (checkbox "lowerDepart"). */
    private String lowerDept;
    private String postFamily;
    private String gradeNo;
    private String mainBusiness;
    private String empTypeCode;
    private String empOffice;
    /** Ngày vào làm từ ~ đến (START_DATE / END_DATE bản cũ). */
    private String startDate;
    private String endDate;

    // ----- Điều kiện riêng từng trang -----
    /** Khoảng thời gian riêng: START_DATE_EXP/_EDU/_BID/_REC/_PUN/_RET bản cũ. */
    private String periodStart;
    private String periodEnd;
    /** Mã phân loại riêng: EMER_TYPE_CODE / FAM_TYPE_CODE / DEGREE_CODE / REWARD_TYPE / PUNISH_CODE. */
    private String typeCodes;
    /** Khẩn cấp: Y = chỉ nơi liên hệ chính (MAIN_LIAISON_OFFICE). */
    private String mainLiaisonOffice;
    /** Học vấn: Y = chỉ bằng được công nhận (FINAL_DEGREE_WHETHER). */
    private String finalDegree;
    private String famName;
    private String cpnyName;
    private String position;
    private String institutionName;
    private String subject;
    private String qualName;
    private String qualLevel;
    private String addressContent;

    // ----- ComplianceSearch: Loại cam kết (SY_LOGIN_COMMIT_INFO.ACTIVITY, SY_CODE 123221) + Năm (YYYY) -----
    private String activity;
    private String year;
}
