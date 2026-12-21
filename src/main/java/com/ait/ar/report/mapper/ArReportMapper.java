package com.ait.ar.report.mapper;

import com.ait.ar.report.dto.ArDeptShiftRowDto;
import org.apache.ibatis.annotations.Mapper;

import java.util.List;
import java.util.Map;

/** Báo cáo chấm công (/report/ar/*) - port từ sqlArReport.xml (Hanwha_HAE). */
@Mapper
public interface ArReportMapper {

    /** Ca làm theo ngày của nhân viên thuộc các phòng ban. Tham số: arMonth (yyyyMM), deptNos (a,b,c). */
    List<ArDeptShiftRowDto> selectDeptShiftList(Map<String, Object> params);

    /** Ca theo lịch công ty trong kỳ chấm công. Tham số: arMonth (yyyyMM). */
    List<ArDeptShiftRowDto> selectCompanyCalendarShiftList(Map<String, Object> params);
}
