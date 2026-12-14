package com.ait.ess.viewDept.mapper;

import com.ait.ess.viewDept.dto.UseOfAnnualLeaveDto;
import org.apache.ibatis.annotations.Mapper;

import java.util.List;
import java.util.Map;

@Mapper
public interface UseOfAnnualLeaveMapper {

    /**
     * Tình hình sử dụng phép năm. Tham số: keyword, deptNos (a,b,c), empOffice, empTypeCode, varYear (YYYY).
     * cpnyId / adminID / lang do LanguageParameterInterceptor tự inject.
     */
    List<UseOfAnnualLeaveDto> selectList(Map<String, Object> params);
}
