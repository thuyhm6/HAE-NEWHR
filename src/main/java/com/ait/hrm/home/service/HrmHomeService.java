package com.ait.hrm.home.service;

import com.ait.hrm.home.dto.HrmHomeAnalyticsDto;
import com.ait.hrm.home.dto.HrmHomePersonDto;
import com.ait.hrm.home.dto.HrmHomeSummaryDto;

import java.util.List;

/**
 * Trang chủ HR Management System (hrm-dashboard) - port từ LoginCtroller#loginHome dự án cũ.
 */
public interface HrmHomeService {

    /** Quyền module + bảng thống kê nhân sự + các cảnh báo cho user đăng nhập. */
    HrmHomeSummaryDto getSummary();

    /** Người đăng nhập thuộc nhóm super / super HR / HR user (isSuperUser or isSuperHrUser or isHrUser của JSP cũ). */
    boolean isCurrentUserHr();

    /**
     * Danh sách nhân viên của 1 ô thống kê.
     *
     * @param type TOTAL | INCUMBENCY | QUIT | NEW
     * @param flag lastYear | lastMonth | currMonth
     */
    List<HrmHomePersonDto> getPersonList(String type, String flag);

    /** KPI + dữ liệu biểu đồ cơ cấu nhân sự / tăng ca cho người phụ trách HR. */
    HrmHomeAnalyticsDto getAnalytics();
}
