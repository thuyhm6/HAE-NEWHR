package com.ait.org.orgManage.dto;

import javax.validation.constraints.NotBlank;
import javax.validation.constraints.Size;

import lombok.Data;

/** Lưu phòng ban (addOrgInfo dự án cũ): newDept = true thêm mới (kiểm tra trùng mã), false cập nhật. */
@Data
public class OrgComposeSaveRequest {
    @NotBlank
    private String resumeNo;

    /** true = thêm mới (tham số NEW bản cũ). Không đặt tên isNew vì Lombok/Jackson sẽ đổi thành "new". */
    private boolean newDept;

    @NotBlank(message = "DEPTNO is required")
    @Size(max = 50)
    private String deptNo;

    private String parentDeptNo;

    @NotBlank(message = "ORG_NAME_ENG is required")
    @Size(max = 200)
    private String orgNameEng;

    @NotBlank(message = "DEPT_TYPE is required")
    private String deptType;

    @Size(max = 10)
    private String orgLevel;

    /** PERSON_ID trưởng phòng; rỗng = Vacancy. */
    private String managerPersonId;

    /** '1' = kiêm nhiệm. */
    private String isPartTime;

    /** DD/MM/YYYY. */
    private String dateCreated;

    private String costCenter;
}
