package com.ait.pa.workManagement.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/** Tỷ lệ bảo hiểm cá nhân (vd. "8%") - port từ select "getEmpInsuranceRate" (sqlViewPaParam.xml) dự án cũ. */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class PaPayStubRateDto {
    private String paramItemNo;
    private String itemValue;
}
