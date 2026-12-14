package com.ait.hrm.contract.dto;

import lombok.Data;

/**
 * Một dòng dữ liệu của 4 màn hình hợp đồng (viewNOContractInfo, viewExpiredContract,
 * viewContractChangeList, viewContractInfoForSearch). Mỗi màn chỉ dùng một phần cột.
 * Ngày đã format sẵn trong SQL dạng DD/MM/YYYY.
 */
@Data
public class HrContractInfoRowDto {
    private String contractNo;
    private String personId;
    private String empId;
    private String localName;
    private String deptName;
    /** Chức vụ (POST_GRADE_NO). */
    private String postGrade;
    /** Chức danh (POSITION_NO). */
    private String positionNoName;
    /** Chức vụ + bậc (RANK - màn gia hạn). */
    private String rank;
    private String dob;
    private String dateStarted;
    private String endProbationDate;
    /** Số năm/tháng thâm niên (màn gia hạn) - frontend tự format theo ngôn ngữ. */
    private Integer seniorityYears;
    private Integer seniorityMonths;
    /** Số lần ký (màn gia hạn: = lần hiện tại + 1). */
    private String totalPeriod;
    /** Loại hợp đồng (mã SY_CODE, parent 123199) và tên. */
    private String contractTypeCode;
    private String contractTypeCodeName;
    /** Hợp đồng hiện tại (màn gia hạn). */
    private String currentContactName;
    /** Thời hạn hợp đồng hiện tại "dd/MM/yyyy-dd/MM/yyyy" (màn gia hạn). */
    private String contractPeriod;
    private String startContractDate;
    private String endContractDate;
    private String contractId;
    private String signDate;
    private String salary;
    private String workContent;
    private String remark;
    /** Người ký / thời gian ký (màn tra cứu). */
    private String signerName;
    private String signedDate;
}
