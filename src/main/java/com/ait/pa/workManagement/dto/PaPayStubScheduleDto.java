package com.ait.pa.workManagement.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Kỳ lương của nhân viên đang đăng nhập (màn hình phiếu lương ESS) -
 * port từ select "paPayScheduleNoByPersonId" (sqlViewPaParam.xml) dự án cũ.
 * paOpenFlag = '1' khi lương đã mở (PA_WORK_FLOW.PA_OPEN_FLAG = 1, đã tới PA_OPEN_DATE và PAY_DATE).
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class PaPayStubScheduleDto {
    private String payScheduleNo;
    private String salaryDistin;
    private String payDate;
    private String paOpenFlag;
}
