package com.ait.hrm.approve.dto;

import lombok.Data;

import javax.validation.constraints.NotBlank;
import javax.validation.constraints.NotNull;
import javax.validation.constraints.Size;

import java.util.Collections;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * DTO màn hình Quản lý thống kê nhân sự (/hrm/approve/ManageCountInfoList) - xem HrManageCountInfoController.
 */
public final class HrManageCountInfoDtos {

    /** Ngày lọc nhận dạng DD/MM/YYYY. */
    private static final Pattern DATE_PATTERN = Pattern.compile("^\\d{2}/\\d{2}/\\d{4}$");

    private HrManageCountInfoDtos() {
    }

    public static boolean isValidDate(String value) {
        return value == null || value.isEmpty() || DATE_PATTERN.matcher(value).matches();
    }

    /** Tham số tìm kiếm + phân trang. */
    @Data
    public static class Filter {
        /** Mã NV hoặc họ tên (bỏ dấu). */
        private String keyword;
        /** Danh sách phòng ban "a,b,c" - lấy cả phòng ban con. */
        private String deptNos;
        private String empOffice;
        private String empTypeCode;
        private String postFamily;
        /** DD/MM/YYYY */
        private String joinDateFrom;
        private String joinDateTo;
        private String leftDateFrom;
        private String leftDateTo;

        /** Các cột tùy chọn client yêu cầu, dạng "key1,key2" (service lọc theo whitelist). */
        private String columns;
        /** Tập cột tùy chọn đã lọc whitelist - do service set, mapper dùng trong &lt;if&gt;. */
        private Set<String> colSet = Collections.emptySet();

        private int draw;
        private int start;
        /** &lt;= 0: lấy toàn bộ (dùng cho xuất Excel). */
        private int length;
    }

    /** Một dòng nhân viên. Cột tùy chọn không được chọn sẽ là null. */
    @Data
    public static class Row {
        // ===== Cột mặc định =====
        private String personId;
        private String empId;
        private String localName;
        private String positionName;
        private String teamName;
        private String partName;
        private String cellName;
        private String dateLeft;
        private String dateStarted;
        private String contractTypeName;

        // ===== Công việc (HR_EMPLOYEE, HR_CONTRACT) =====
        private String englishName;
        private String deptName;
        private String postGradeName;
        private String postFamilyName;
        private String empTypeName;
        private String empOfficeName;
        private String mainBusinessName;
        private String costCenterName;
        private String payStepName;
        private String endProbationDate;
        /** Tổng số tháng thâm niên (frontend định dạng "x năm y tháng"). */
        private Integer workMonths;
        private String contractStartDate;
        private String contractEndDate;

        // ===== Cá nhân (HR_PERSONAL_INFO) =====
        private String sexName;
        private String dob;
        private Integer age;
        private String idcardNo;
        private String idcardStartDate;
        private String issuingAuthority;
        private String nationalityName;
        private String nationName;
        private String maritalStatusName;
        private String cellphone;
        private String email;
        private String emailSecond;
        private String regPlace;
        private String origin;
        private String height;
        private String weight;

        // ===== Học vấn (HR_EDUCATION) =====
        private String degreeName;
        private String institutionName;
        private String subject;
        private String graduationDate;

        // ===== Địa chỉ (HR_ADDRESS_MATTERS) =====
        private String currentAddress;
        private String addressList;

        // ===== Liên hệ khẩn cấp (HR_EMERGENCY_ADDRESS) =====
        private String emerName;
        private String emerRelation;
        private String emerPhone;
        private String emerAddress;

        // ===== Gia đình (HR_FAMILY) =====
        private String spouseName;
        private Integer childrenCount;
        private Integer familyCount;
        private String familyList;
    }

    /** Biểu mẫu cột hiển thị đã lưu của người dùng (SY_USER_COLUMN_TEMPLATE). */
    @Data
    public static class ColumnTemplate {
        private Long templateNo;
        private String templateName;
        /** Key cột tùy chọn "a,b,c". */
        private String columnKeys;
        /** DD/MM/YYYY HH24:MI */
        private String updateDate;
    }

    /** Lưu biểu mẫu: trùng tên (của chính người dùng) thì ghi đè danh sách cột. */
    @Data
    public static class TemplateSaveRequest {
        @NotBlank
        @Size(max = 100)
        private String templateName;
        /** Key cột tùy chọn "a,b,c" - service lọc theo whitelist. */
        @NotBlank
        @Size(max = 4000)
        private String columnKeys;
    }

    @Data
    public static class TemplateDeleteRequest {
        @NotNull
        private Long templateNo;
    }
}
