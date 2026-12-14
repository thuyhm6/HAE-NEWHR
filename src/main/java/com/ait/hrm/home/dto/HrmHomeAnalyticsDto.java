package com.ait.hrm.home.dto;

import lombok.Data;

import java.util.ArrayList;
import java.util.List;

/** Dữ liệu biểu đồ/báo cáo cho dashboard HRM (người phụ trách HR). */
@Data
public class HrmHomeAnalyticsDto {
    private HrmHomeKpiDto kpi = new HrmHomeKpiDto();
    /** Nhân sự đang làm theo phòng ban cấp 2 (team), giảm dần. */
    private List<HrmHomeLabelValueDto> deptHeadcount = new ArrayList<>();
    private List<HrmHomeLabelValueDto> gender = new ArrayList<>();
    /** code: U25, 25_29, 30_34, 35_39, 40_49, 50P, NA (đúng thứ tự). */
    private List<HrmHomeLabelValueDto> ageGroups = new ArrayList<>();
    /** code: LT1, 1_3, 3_5, 5_10, 10P (đúng thứ tự). */
    private List<HrmHomeLabelValueDto> seniorityGroups = new ArrayList<>();
    private List<HrmHomeLabelValueDto> empTypes = new ArrayList<>();
    /** Giờ tăng ca đã duyệt 12 tháng gần nhất - code = YYYYMM, label = MM/YYYY. */
    private List<HrmHomeLabelValueDto> otMonthly = new ArrayList<>();
}
