package com.ait.org.orgManage.dto;

import lombok.Data;

/** Option chung (mã + tên) cho dropdown: phòng ban HR_DEPARTMENT, phòng ban theo phiên bản (ORG_INFO), mã chi phí. */
@Data
public class OrgCodeOptionDto {
    private String code;
    private String name;
    /** Mã phòng ban cha - chỉ có với danh sách phòng ban (để dựng cây). */
    private String parentCode;
}
