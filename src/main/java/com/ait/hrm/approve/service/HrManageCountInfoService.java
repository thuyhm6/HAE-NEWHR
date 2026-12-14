package com.ait.hrm.approve.service;

import com.ait.hrm.approve.dto.HrManageCountInfoDtos;
import com.ait.sy.sys.dto.DataTablesResponse;

public interface HrManageCountInfoService {

    /** Danh sách nhân viên toàn công ty kèm các cột thống kê được chọn (length &lt;= 0: lấy toàn bộ). */
    DataTablesResponse<HrManageCountInfoDtos.Row> getPageList(HrManageCountInfoDtos.Filter filter);
}
