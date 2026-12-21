package com.ait.ess.viewDept.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ManageCountItemDto {
    private String code;
    private String label;
    private int count;
    /** Cấp phòng ban (DEPT_LEVEL 1, 2, 3) - chỉ có ở thống kê theo phòng ban. */
    private Integer deptLevel;
}
