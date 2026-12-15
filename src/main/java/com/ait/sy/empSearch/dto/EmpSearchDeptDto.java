package com.ait.sy.empSearch.dto;

import lombok.Data;

/** Node phòng ban cho cây chọn bộ phận trong popup tìm nhân viên (cùng dạng AuthorizedDeptNode phía Angular). */
@Data
public class EmpSearchDeptDto {
    private String id;
    private String text;
    private String parent;
}
