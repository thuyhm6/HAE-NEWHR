package com.ait.ess.viewDept.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ArPersonalSelfDetailDto {
    private String pkNo;
    private String personId;
    private String empId;
    private String localName;
    private String shiftNo;
    private String shiftName;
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
    /** Thời lượng đã định dạng (x Day / x Hour / x Hour y Min) như bản cũ */
    private String applyLength;
    private String remark;

    private String startDate;
    private String endDate;
}
