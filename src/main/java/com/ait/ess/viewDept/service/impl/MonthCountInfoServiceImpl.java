package com.ait.ess.viewDept.service.impl;

import com.ait.ess.viewDept.dto.MonthCountInfoDtos;
import com.ait.ess.viewDept.mapper.MonthCountInfoMapper;
import com.ait.ess.viewDept.service.MonthCountInfoService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class MonthCountInfoServiceImpl implements MonthCountInfoService {

    private static final Logger log = LoggerFactory.getLogger(MonthCountInfoServiceImpl.class);

    @Autowired
    private MonthCountInfoMapper mapper;

    @Override
    @Transactional(readOnly = true)
    public MonthCountInfoDtos.Summary getSummary(MonthCountInfoDtos.Filter filter) {
        log.debug("Thống kê vào làm/nghỉ việc theo tháng - year={}, deptNos={}, empTypeCodes={}",
                filter.getYear(), filter.getDeptNos(), filter.getEmpTypeCodes());
        try {
            // Tổng hợp không lọc theo 1 phòng ban / loại số liệu (chỉ dùng cho API chi tiết).
            filter.setDeptNo(null);
            filter.setType(null);
            filter.setMonth(null);

            MonthCountInfoDtos.Summary summary = new MonthCountInfoDtos.Summary();
            summary.setYear(filter.getYear());
            summary.setOpeningHeadcount(mapper.countOpeningHeadcount(filter));

            List<MonthCountInfoDtos.MonthRow> months = mapper.selectMonthSummary(filter);
            summary.setMonths(months);
            int totalJoin = 0;
            int totalLeave = 0;
            for (MonthCountInfoDtos.MonthRow m : months) {
                totalJoin += m.getJoinCount();
                totalLeave += m.getLeaveCount();
            }
            summary.setTotalJoin(totalJoin);
            summary.setTotalLeave(totalLeave);

            summary.setDepts(pivotDept(mapper.selectDeptMonthSummary(filter)));
            return summary;
        } catch (Exception e) {
            log.error("Lỗi khi thống kê vào làm/nghỉ việc theo tháng (year={}): {}", filter.getYear(), e.getMessage(), e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<MonthCountInfoDtos.EmpRow> getEmpList(MonthCountInfoDtos.Filter filter) {
        log.debug("Danh sách NV thống kê theo tháng - year={}, type={}, month={}, deptNo={}",
                filter.getYear(), filter.getType(), filter.getMonth(), filter.getDeptNo());
        try {
            return mapper.selectEmpList(filter);
        } catch (Exception e) {
            log.error("Lỗi khi lấy danh sách NV thống kê theo tháng (year={}, type={}, month={}): {}",
                    filter.getYear(), filter.getType(), filter.getMonth(), e.getMessage(), e);
            throw e;
        }
    }

    /** Gom các dòng (phòng ban, tháng) thành 1 dòng / phòng ban với mảng 12 tháng, giữ thứ tự SQL. */
    private List<MonthCountInfoDtos.DeptRow> pivotDept(List<MonthCountInfoDtos.DeptMonthRow> flat) {
        Map<String, MonthCountInfoDtos.DeptRow> map = new LinkedHashMap<>();
        for (MonthCountInfoDtos.DeptMonthRow r : flat) {
            if (r.getMonth() < 1 || r.getMonth() > 12) {
                continue;
            }
            MonthCountInfoDtos.DeptRow row = map.get(r.getDeptNo());
            if (row == null) {
                row = new MonthCountInfoDtos.DeptRow();
                row.setDeptNo(r.getDeptNo());
                row.setDeptName(r.getDeptName() != null ? r.getDeptName() : r.getDeptNo());
                map.put(r.getDeptNo(), row);
            }
            row.getJoinCounts()[r.getMonth() - 1] += r.getJoinCount();
            row.getLeaveCounts()[r.getMonth() - 1] += r.getLeaveCount();
            row.setTotalJoin(row.getTotalJoin() + r.getJoinCount());
            row.setTotalLeave(row.getTotalLeave() + r.getLeaveCount());
        }
        return new ArrayList<>(map.values());
    }
}
