package com.ait.ar.attendanceSettings.dto;

import lombok.Data;

/** Ngày lễ pháp định (AR_CALENDER) - port select "getStatutoryHolidaysLists" (sqlCycle.xml). */
@Data
public class ArStatutoryHolidayDto {
    /** DD/MM/YYYY */
    private String ddate;
    private String iyear;
    /** Tính chất ngày: 1441 cuối tuần, 1442 ngày lễ. */
    private String typeId;
    private String typeName;
    private String shiftNo;
    private String shiftName;
    private String remark;
    private String updaterEmpId;
    private String updaterName;
    private String updatedIp;
    /** DD/MM/YYYY HH24:MI:SS */
    private String updateDate;
}
