package com.ait.hrm.home.mapper;

import com.ait.hrm.home.dto.HrmHomeKpiDto;
import com.ait.hrm.home.dto.HrmHomeLabelValueDto;
import com.ait.hrm.home.dto.HrmHomePersonDto;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

/**
 * Trang chủ HR Management System - các tham số cpnyId / adminID (= PERSON_ID) / lang do
 * LanguageParameterInterceptor tự inject.
 */
@Mapper
public interface HrmHomeMapper {

    /** Danh sách ROLE_GROUP_ID đang hiệu lực của user đăng nhập. */
    List<String> selectRoleGroupIds();

    /** Đếm nhân viên theo type (TOTAL/INCUMBENCY/QUIT/NEW) và flag (lastYear/lastMonth/currMonth). */
    int countEmp(@Param("type") String type, @Param("flag") String flag);

    /** Danh sách nhân viên tương ứng với 1 ô trong bảng thống kê. */
    List<HrmHomePersonDto> selectPersonList(@Param("type") String type, @Param("flag") String flag);

    int countNotExistsContract();

    int countExpiringContract();

    int countPhotoMissing();

    int countBecomeRegular();

    int countFamily();

    // ===== Dashboard phân tích cho người phụ trách HR =====

    HrmHomeKpiDto selectKpi();

    List<HrmHomeLabelValueDto> selectDeptHeadcount();

    List<HrmHomeLabelValueDto> selectGender();

    List<HrmHomeLabelValueDto> selectAgeGroups();

    List<HrmHomeLabelValueDto> selectSeniorityGroups();

    List<HrmHomeLabelValueDto> selectEmpTypes();

    List<HrmHomeLabelValueDto> selectOtMonthly();
}
