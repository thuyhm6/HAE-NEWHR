package com.ait.hrm.empinfo.dto;

import lombok.Data;

/**
 * Tham số tìm kiếm Thẻ nhân sự HAE (/hrm/empinfo/viewHAECardInfoList) - port từ form "seach_*"
 * của viewHAECardInfoList.jsp dự án cũ. Các tham số nhiều giá trị truyền dạng "a,b,c".
 */
@Data
public class HaeCardSearchDto {
    /** Mã NV / họ tên / tên tiếng Anh (seach_KEY). */
    private String keyword;
    /** Phòng ban (seach_DEPTNO) - nhiều giá trị. */
    private String deptNos;
    /** "1" = gồm phòng ban cấp dưới (seach_SON_FLAG). */
    private String sonFlag;
    /** Ngày vào làm từ/đến dd/MM/yyyy (seach_START_DATE_JOIN / seach_END_DATE_JOIN). */
    private String joinDateFrom;
    private String joinDateTo;
    /** Ngày nghỉ việc từ/đến dd/MM/yyyy (seach_START_DATE_LEFT / seach_END_DATE_LEFT). */
    private String leftDateFrom;
    private String leftDateTo;
    /** Trạng thái làm việc - EMP_OFFICE (seach_EMP_OFFICE, parent 15118). */
    private String empOffices;
    /** Chức vụ - POST_GRADE_NO (GRADE_NO). */
    private String gradeNos;
    /** Loại nhân viên - EMP_TYPE_CODE (seach_EMP_TYPE_CODE, parent 13864). */
    private String empTypeCodes;
    /** PERSON_ID nội bộ khi tải chi tiết từng thẻ. */
    private String personId;
}
