package com.ait.ess.viewDept.mapper;

import com.ait.ess.viewDept.dto.MonthCountInfoDtos;
import org.apache.ibatis.annotations.Mapper;

import java.util.List;

/**
 * Thống kê vào làm / nghỉ việc theo tháng trong phạm vi phòng ban người đăng nhập phụ trách.
 */
@Mapper
public interface MonthCountInfoMapper {

    /** Nhân sự đang làm việc tại 31/12 năm trước. */
    long countOpeningHeadcount(MonthCountInfoDtos.Filter filter);

    /** 12 dòng số vào / nghỉ / nhân sự cuối tháng. */
    List<MonthCountInfoDtos.MonthRow> selectMonthSummary(MonthCountInfoDtos.Filter filter);

    /** Số vào / nghỉ theo phòng ban + tháng (dòng phẳng, chỉ có dòng khác 0). */
    List<MonthCountInfoDtos.DeptMonthRow> selectDeptMonthSummary(MonthCountInfoDtos.Filter filter);

    /** Danh sách nhân viên ứng với 1 ô số liệu. */
    List<MonthCountInfoDtos.EmpRow> selectEmpList(MonthCountInfoDtos.Filter filter);
}
