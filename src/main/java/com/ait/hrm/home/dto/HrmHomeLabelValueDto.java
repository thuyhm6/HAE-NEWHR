package com.ait.hrm.home.dto;

import lombok.Data;

/** 1 điểm dữ liệu biểu đồ dashboard HRM: code (mã nhóm, có thể null), label (tên hiển thị), value. */
@Data
public class HrmHomeLabelValueDto {
    private String code;
    private String label;
    private Double value;
    /** Cấp phòng ban (DEPT_LEVEL 1, 2, 3) - chỉ có ở biểu đồ phòng ban. */
    private Integer deptLevel;
}
