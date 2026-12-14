package com.ait.pa.workManagement.dto;

import lombok.Data;

/**
 * Hạng mục nhập theo nhân viên (cây bên trái trang Import dữ liệu lương) - port từ
 * select "getPaInputItemParamList" (sqlViewPaParam.xml) dự án cũ.
 */
@Data
public class PaParamUploadItemDto {
    /** PA_PARAM_ITEM_PARAM.PARAM_NO - mã ghi vào cột "Item Code" của file mẫu */
    private String paramNo;
    /** PA_PARAM_ITEM.PARAM_ITEM_NO - giá trị checkbox bản cũ */
    private String paramItemNo;
    private String paramItemId;
    private String aliasName;
    /** 1..10: nhóm hạng mục (tiêu chuẩn, điều chỉnh trả lương, ...) */
    private String itemType;
}
