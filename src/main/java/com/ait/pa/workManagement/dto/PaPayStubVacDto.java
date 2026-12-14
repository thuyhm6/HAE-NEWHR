package com.ait.pa.workManagement.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/** Thông tin phép năm trên phiếu lương - port từ select "paEmpVacInfo" (sqlViewPaParam.xml) dự án cũ. */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class PaPayStubVacDto {
    private Double totVacCnt;
    private Double lastYearVac;
    private Double addVac;
    private Double useVacCnt;
    private Double useVac;
    private Double affirmUseVac;
}
