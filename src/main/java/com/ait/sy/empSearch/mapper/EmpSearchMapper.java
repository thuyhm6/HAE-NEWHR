package com.ait.sy.empSearch.mapper;

import com.ait.sy.empSearch.dto.EmpSearchDeptDto;
import com.ait.sy.empSearch.dto.EmpSearchDto;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

@Mapper
public interface EmpSearchMapper {

    List<EmpSearchDto> selectEmployeeList(@Param("keyword") String keyword,
                                          @Param("deptNo") String deptNo,
                                          @Param("status") String status,
                                          @Param("includeAdmin") boolean includeAdmin,
                                          @Param("authorizedOnly") boolean authorizedOnly);

    List<EmpSearchDeptDto> selectDeptList();
}
