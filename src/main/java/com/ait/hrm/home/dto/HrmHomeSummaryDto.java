package com.ait.hrm.home.dto;

import lombok.Data;

import java.util.ArrayList;
import java.util.List;

/**
 * Dữ liệu trang chủ HR Management System (hrm-dashboard) - port từ LoginCtroller#loginHome
 * + login/main_hub.jsp dự án cũ.
 */
@Data
public class HrmHomeSummaryDto {

    // ===== Quyền (role group của user đăng nhập) - quyết định ô module nào bấm được =====
    private boolean superUser;
    private boolean superHrUser;
    private boolean hrUser;
    private boolean orgUser;
    private boolean arUser;
    private boolean wageUser;
    private boolean baoXianUser;
    private boolean recruitUser;
    private boolean evsUser;
    private boolean traUser;
    private boolean informationUser;
    private boolean gaViewUser;

    /** Bảng thống kê nhân sự: TOTAL, INCUMBENCY, QUIT, NEW x (năm trước, tháng trước, tháng này). */
    private List<HrmHomeEmpStatDto> empStats = new ArrayList<>();

    // ===== Cảnh báo - chỉ tính khi superUser / superHrUser / hrUser (null = không có quyền) =====
    private Integer notExistsContractCnt;
    private Integer expiringContractCnt;
    private Integer photoMissingCnt;
    private Integer becomeRegularCnt;
    private Integer familyCnt;
}
