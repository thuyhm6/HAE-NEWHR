package com.ait.ess.viewDept.service;

import com.ait.ess.viewDept.dto.UseOfAnnualLeaveDto;

import java.util.List;

public interface UseOfAnnualLeaveService {

    /**
     * Danh sách tình hình sử dụng phép năm của nhân viên thuộc phòng ban mình quản lý / phụ trách.
     *
     * @param varYear năm (YYYY) - trống thì lấy năm hiện tại (giống bản cũ)
     * @param deptNos danh sách mã phòng ban nối bằng dấu phẩy
     */
    List<UseOfAnnualLeaveDto> getList(String keyword, String deptNos, String empOffice, String empTypeCode, String varYear);
}
