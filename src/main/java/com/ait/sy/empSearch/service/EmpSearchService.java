package com.ait.sy.empSearch.service;

import com.ait.sy.empSearch.dto.EmpSearchDeptDto;
import com.ait.sy.empSearch.dto.EmpSearchDto;

import java.util.List;

/** Tìm nhân viên dùng chung cho ô "Mã nhân viên/Họ tên" ở mọi màn hình. */
public interface EmpSearchService {

    /**
     * @param status       15119 = đang làm, 15120 = nghỉ việc, rỗng = tất cả
     * @param includeAdmin true chỉ dùng cho module Cài đặt hệ thống (cho phép tìm tài khoản admin EMPID 1111*)
     */
    List<EmpSearchDto> getEmployeeList(String keyword, String deptNo, String status, boolean includeAdmin);

    List<EmpSearchDeptDto> getDeptList();
}
