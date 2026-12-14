package com.ait.ar.attendanceMintenance.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ArAttendanceSearchDto {
    private Long pkNo;
    private String personId;
    private String empId;
    private String localName;
    private String deptNo;
    private String deptName;
    private String postGradeNo;
    private String postGradeName;
    private String postFamily;
    private String postFamilyName;

    private String arDateStr;
    private String arMonthStr;
    private String fromTime;
    private String toTime;
    private String quantity;
    private String unit;
    private String dateType;
    private String itemNo;
    private String itemName;
    private String shiftNo;
    private String shiftName;
    private String statusCode;
    private String statusName;
    private String remark;

    private String createDate;
    private String createdBy;
    private String updateDate;
    private String updatedBy;
    private String activity;
    private String orderNo;

    private String keyword;
    private String deptNos;
    private String fromDate;
    private String toDate;

    // ── Cột bổ sung theo JSP cũ (getLeaveManagentForSearchInfoList / getSearchApplyOtInfoList) ──
    /** Thứ trong tuần: 1 = Chủ nhật ... 7 = Thứ bảy (TO_CHAR(...,'D')). */
    @JsonProperty("iWeek")
    private String iWeek;
    /** Ca làm thực tế của ngày công (GET_AR_SHIFTNO). */
    private String shiftGroupName;
    private String shiftStartTime;
    private String shiftEndTime;
    private String indoorTime;
    private String outdoorTime;

    // ── Bộ lọc bổ sung ──
    /** Danh sách loại chấm công (a,b,c) - AR_DETAIL_ITEM của JSP. */
    private String itemNos;
    /** Thời gian tăng ca tối thiểu (>=) - OT_LENGTH của JSP. */
    private String otLength;
}
