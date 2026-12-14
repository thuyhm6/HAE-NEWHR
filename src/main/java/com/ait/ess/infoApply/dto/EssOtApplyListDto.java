package com.ait.ess.infoApply.dto;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class EssOtApplyListDto {
    private String applyNo;
    private String personId;
    private String otTypeCode;
    private String otTypeName;
    private String applyOtDate;
    private String otFromTime;
    private String otToTime;
    /** DD/MM/YYYY */
    private String otFromDate;
    private String otToDate;
    /** AR_GET_OT_CLASH: -1/-2 = đã khóa */
    private String arFlag;
    private String otApplyHour;
    private String deductYn;
    private String applyOtRemark;
    private String affirmFlag;
    private String affirmFlagName;
    private String confirmFlag;
    private String confirmFlagName;
    private String createdBy;
    private String createdIp;
    private String usecarYn;
    private String carAddress;
    private String carAddressName;
    private String carAddressDetail;
    private String carAddressDetailName;

    // Search params
    private String otTypeCodeSearch;
    private String affirmFlagSearch;
    private String fromDate;
    private String toDate;
}
