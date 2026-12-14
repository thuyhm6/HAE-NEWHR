package com.ait.pa.workManagement.service;

import com.ait.exception.BusinessException;
import com.ait.pa.workManagement.dto.PaPayStubDto;
import com.ait.pa.workManagement.dto.PaPayStubScheduleDto;

import java.util.List;

public interface PaPayStubService {

    List<PaPayStubDto> loadPayStubs(PaPayStubDto params, String lang);

    List<PaPayStubDto> loadSelfPayStub(PaPayStubDto params, String lang) throws BusinessException;

    List<PaPayStubDto> getEmployeeList(PaPayStubDto params);

    /** Danh sách kỳ lương của nhân viên đang đăng nhập (màn hình ESS). */
    List<PaPayStubScheduleDto> getSelfScheduleList();
}
