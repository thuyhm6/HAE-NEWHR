package com.ait.pa.workManagement.dto;

import lombok.Data;

/**
 * 1 dòng sheet TemplateCode của file mẫu (dropdown "Item Select") - port từ câu PA_SQL của
 * ExcelExportCtroller#downloadPaExcelTemplate dự án cũ.
 */
@Data
public class PaParamUploadCodeDto {
    private String description;
    private String codeNo;
    private String codeName;
}
