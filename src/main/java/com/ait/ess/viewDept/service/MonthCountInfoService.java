package com.ait.ess.viewDept.service;

import com.ait.ess.viewDept.dto.MonthCountInfoDtos;

import java.util.List;

/**
 * Thống kê vào làm / nghỉ việc theo tháng trong phạm vi phòng ban người đăng nhập phụ trách
 * (/ess/viewDept/monthCountInfoList).
 */
public interface MonthCountInfoService {

    /** Tổng hợp 12 tháng + bảng phòng ban × tháng của năm {@code filter.year}. */
    MonthCountInfoDtos.Summary getSummary(MonthCountInfoDtos.Filter filter);

    /** Danh sách nhân viên ứng với 1 ô số liệu (type/month/deptNo). */
    List<MonthCountInfoDtos.EmpRow> getEmpList(MonthCountInfoDtos.Filter filter);
}
