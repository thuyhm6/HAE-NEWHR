package com.ait.hrm.recruitManage.dto;

import lombok.Data;

import java.util.List;

/** Điều kiện tìm kiếm màn hình Tra cứu quyết định (viewExperienceList). Ngày dạng DD/MM/YYYY. */
@Data
public class HrExperienceSearchRequest {

    private String personId;
    private String keyword;
    private String startDate;
    private String endDate;
    private List<String> transCodes;
    private List<String> transReasons;
    private String deptNo;
    /** "1": gồm phòng ban cấp dưới. */
    private String sonFlag;
    private List<String> postFamilies;
    private List<String> empTypeCodes;
    private List<String> empOffices;
    private String startDateJoin;
    private String endDateJoin;
}
