package com.ait.pa.salary.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/** Lựa chọn giá trị phân biệt (PA_PARAM_DATA_LIST) cho hạng mục không theo nhân viên. */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class PaParamDistinctOptionDto {
    private String fieldValue;
    private String fieldName;
}
