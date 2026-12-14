package com.ait.pa.salaryCanShu.service;

import com.ait.exception.BusinessException;
import com.ait.pa.salaryCanShu.dto.PaHaoFengAddRequest;
import com.ait.pa.salaryCanShu.dto.PaHaoFengDto;
import com.ait.pa.salaryCanShu.dto.PaHaoFengPayStepDto;
import com.ait.pa.salaryCanShu.dto.PaHaoFengSaveRequest;

import java.util.List;

/** Bậc lương (/pa/salaryCanShu/viewHaoFengSetList) - port từ SalaryCanShuSer (phần HaoFeng) dự án cũ. */
public interface PaHaoFengService {

    List<PaHaoFengDto> getList(PaHaoFengDto params);

    List<PaHaoFengPayStepDto> getPayStepList(String postGradeNo);

    void add(PaHaoFengAddRequest request) throws BusinessException;

    int save(PaHaoFengSaveRequest request) throws BusinessException;

    int disable(List<Long> seqs);
}
