package com.ait.pa.salaryCanShu.dto;

import lombok.Data;

/** Bậc lương của 1 chức vụ (dropdown) - port từ select "viewHaoFeng" (sqlSalaryCs.xml) dự án cũ. */
@Data
public class PaHaoFengPayStepDto {
    private String payStep;
    private String payStepName;
}
