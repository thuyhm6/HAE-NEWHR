package com.ait.pa.workManagement.dto;

import lombok.Data;

/**
 * 1 dòng dữ liệu import trong PA_PARAM_DATA_TEMP (cột kiểu cũ PARAM_ITEM_NO / START_MONTH MMYYYY) -
 * port từ importPARAMTemp + select "getImportCompareList" (sqlViewPaParam.xml) dự án cũ.
 */
@Data
public class PaParamUploadTempDto {
    /** Mã hạng mục trong file (= PA_PARAM_ITEM_PARAM.PARAM_NO) */
    private String paramItemNo;
    private String paramItemName;
    private String empId;
    /** MMYYYY */
    private String startMonth;
    /** MMYYYY - có thể trống */
    private String endMonth;
    private String returnValue;
    private String remark;
    /** Lỗi do PA_CHECK_PARAM_DATA_EXCEL_P ghi vào */
    private String uploadErrorMsg;
}
