package com.ait.ess.viewDept.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class OtApplyPersonalSelfDetailDto {
    private String pkNo;
    private String personId;
    private String empId;
    private String localName;
    private String shiftNo;
    private String shiftName;
    private String workTime;
    private String arDateStr;
    private String itemNo;
    private String itemName;
    private String fromTimeStr;
    private String toTimeStr;
    private String quantity;
    /** HH24:MI */
    private String shiftStartTime;
    private String shiftEndTime;
    private String indoorTime;
    private String outdoorTime;
    private String remark;
    /** Danh sách mã tăng ca (ITEM_NO="a,b,c" bản cũ) */
    private java.util.List<String> itemNos;

    private String startDate;
    private String endDate;
}
