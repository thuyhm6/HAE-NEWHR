package com.ait.ar.attendanceSettings.dto;

import lombok.Data;

/** Công thức tổng hợp (AR_STA_FORMULAR) - port select "getsummaryFormulaList"/"getFormulaInfo" (sqlSummaryFormula.xml). */
@Data
public class ArStaFormulaDto {
    private String formularNo;
    private String itemNo;
    private String condition;
    private String formular;
}
