package com.ait.hrm.recruitManage.dto;

import lombok.Data;

/** Dòng kết quả màn hình Tra cứu quyết định (viewExperienceList) - HR_EXPERIENCE_INSIDE. */
@Data
public class HrExperienceRowDto {

    private String seq;
    private String personId;
    private String startDate;
    private String transCodeName;
    private String transResourceName;
    private String localName;
    private String empId;
    private String deptName;
    private String empTypeCodeName;
    private String postGradeNoName;
    private String mainBusinessName;
    private String empOfficeName;
    private String remark;
}
