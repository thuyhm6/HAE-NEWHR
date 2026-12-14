package com.ait.ess.viewDept.dto;

import lombok.Data;

/** Tổng hợp giờ tăng ca cá nhân (cột cố định như viewOtApplyPersonalSelfList.jsp dự án cũ). */
@Data
public class OtApplyPersonalSelfSumDto {
    private String personId;
    private String empId;
    private String localName;
    /** GET_AR_OT_TOTAIL_INTERVAL '200' - tổng */
    private String otTotal;
    /** '141444' - ngày thường */
    private String weekdayOtTotal;
    /** '141447' - ngày nghỉ có lương */
    private String saturdayOtTotal;
    /** '141445' - cuối tuần */
    private String weekendOtTotal;
    /** '141446' - ngày lễ */
    private String holidayOtTotal;

    /** DD/MM/YYYY */
    private String startDate;
    private String endDate;
}
