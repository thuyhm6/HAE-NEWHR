package com.ait.org.orgManage.dto;

import java.util.List;

import javax.validation.constraints.NotBlank;

import lombok.Data;

/**
 * Tham số chung cho các thao tác của màn Biên soạn tổ chức (port executeMoveEmp / modifyOrgOrderNo /
 * modifyOrgMerge / modifyOrgSplit dự án cũ). Mỗi API chỉ dùng các trường liên quan.
 */
@Data
public class OrgComposeActionRequest {
    @NotBlank
    private String resumeNo;

    /** Phòng ban đích (chuyển NV, gộp) / phòng ban thao tác (tách). */
    private String deptNo;

    /** Phòng ban cha (sắp xếp thứ tự). */
    private String parentDeptNo;

    /** Danh sách mã phòng ban (thứ tự mới khi sắp xếp, các phòng ban nguồn khi gộp). */
    private List<String> deptNos;

    /** PERSON_ID (chuyển NV) hoặc EMPID (tách phòng ban). */
    private List<String> ids;

    /** Tách phòng ban: INIT | ADD | DELETE | MOVE | SAVE (giữ nguyên tham số TYPE của PR_SPLIT_ORG). */
    private String type;

    /** Tách phòng ban - lưu: phòng ban đích đang hiển thị (NEW_DEPTNO bản cũ). */
    private String newDeptNo;
}
