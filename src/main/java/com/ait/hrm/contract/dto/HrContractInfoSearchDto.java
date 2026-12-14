package com.ait.hrm.contract.dto;

import lombok.Data;

/**
 * Tham số tìm kiếm dùng chung cho 4 màn hình hợp đồng (port từ form "seach_*" dự án cũ):
 * viewNOContractInfo, viewExpiredContract, viewContractChangeList, viewContractInfoForSearch.
 * Các tham số cpnyId/lang/adminID được LanguageParameterInterceptor inject tự động.
 */
@Data
public class HrContractInfoSearchDto {
    /** Mã NV / họ tên (seach_KEY). */
    private String keyword;
    /** Danh sách phòng ban "a,b,c" - lọc cả phòng ban con (seach_DEPTNO + CONNECT BY). */
    private String deptNos;
    /** Loại hợp đồng (seach_CONTRACT_TYPE_CODE). */
    private String contractTypeCode;
    /** Ngày kết thúc HĐ từ/đến - dd/MM/yyyy (seach_S_END_DATE / seach_E_END_DATE). */
    private String endDateFrom;
    private String endDateTo;
    /** Ngày bắt đầu HĐ từ/đến - dd/MM/yyyy (seach_S_START_DATE / seach_E_START_DATE). */
    private String startDateFrom;
    private String startDateTo;
    /** Trạng thái làm việc - HR_EMPLOYEE.EMP_OFFICE (seach_STATUS_CODE). */
    private String statusCode;
    /** Số lần ký: 0 = lớn hơn hoặc bằng, 1 = bằng (seach_eqOrMore). */
    private String eqOrMore;
    /** Số lần ký so sánh (seach_CONCOUNT). */
    private String conCount;
    /** Y = chỉ hợp đồng còn hiệu lực (showAllFlag). */
    private String showAllFlag;
}
