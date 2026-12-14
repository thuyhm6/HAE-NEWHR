package com.ait.evs.manage.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Lựa chọn mã dùng chung cho các bộ lọc module EVS (thay cho tag ait:evsCodeMulti
 * và các câu SQL OCC_GROUP_SQL / GROUP_SQL / LIST_TYPE_SQL của dự án cũ).
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class EvsCodeOptionDto {
    private String code;
    private String name;
}
