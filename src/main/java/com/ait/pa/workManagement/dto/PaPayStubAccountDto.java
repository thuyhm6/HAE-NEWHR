package com.ait.pa.workManagement.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/** Tài khoản nhận lương trên phiếu lương - port từ select "paEmpAccount" (sqlViewPaParam.xml) dự án cũ. */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class PaPayStubAccountDto {
    private String accountType;
    private String accountNo;
}
