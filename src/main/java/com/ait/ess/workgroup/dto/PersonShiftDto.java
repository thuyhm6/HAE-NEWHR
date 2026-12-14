package com.ait.ess.workgroup.dto;

import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class PersonShiftDto {

    // Kết quả truy vấn (port từ getPersonShift - sqlPersonShfit.xml dự án cũ)
    private String ddateStr;        // DDATE_STR  — Ngày (DD/MM/YYYY)
    private String overTypeIdName;  // OVERTYPEID_NAME
    private String shiftName;       // SHIFT_NAME — Trạng thái làm việc (cột WORKTYPE của JSP)
    private String dateType;        // DATE_TYPE
    private String dateName;        // DATE_NAME — Loại ngày
    private String shiftStartTime;  // SHIFT_START_TIME
    private String shiftEndTime;    // SHIFT_END_TIME

    // Tham số filter (từ request)
    private String startDate;  // YYYY-MM-DD
    private String endDate;    // YYYY-MM-DD
}
