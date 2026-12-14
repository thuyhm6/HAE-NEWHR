package com.ait.ess.infoApplyLeave.dto;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class EssCardApplyListDto {
    private String applyNo;
    private String personId;
    private String arDateStr;
    private String itemNo;
    private String itemName;
    private String indoorTime;
    private String outdoorTime;
    private String fromTime;
    private String toTime;
    private String shiftName;
    private String workTime;
    /** DD/MM/YYYY HH24:MI */
    private String shiftStartTime;
    private String shiftEndTime;
    /** 0/1/2: chưa xác nhận / nhân sự duyệt / nhân sự từ chối */
    private String confirmFlag;
    private String applyReason;
    private String affirmFlag;
    private String affirmFlagName;
    private String hrComment;
    private String workHour;

    // search params
    private String affirmFlagSearch;
    private String startDate;
    private String endDate;
}
