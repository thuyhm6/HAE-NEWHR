package com.ait.ess.viewDept.mapper;

import com.ait.ess.viewDept.dto.DeptPersonInfoDto;
import com.ait.ess.viewDept.dto.DeptPersonalInfoManageDto;
import com.ait.ess.viewDept.dto.ManageEmpPositionEmpInfoDto;
import com.ait.ess.viewDept.dto.ManageEmpPositionInfoDto;
import com.ait.ess.viewDept.dto.ManageEmpPositionInsideDto;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

@Mapper
public interface ManageEmpPositionInfoMapper {
    List<ManageEmpPositionInfoDto> selectManageEmpPositionInfoList(ManageEmpPositionInfoDto params);

    List<DeptPersonalInfoManageDto> selectDeptPersonalInfoManageList(ManageEmpPositionInfoDto params);

    List<ManageEmpPositionInsideDto> selectInsideExperienceList(@Param("personId") String personId);

    ManageEmpPositionEmpInfoDto selectEmpInfoById(@Param("personId") String personId);

    DeptPersonInfoDto selectDeptPersonInfoByEmpId(@Param("empId") String empId);
}
