package com.ait.hrm.empinfo.mapper;

import com.ait.hrm.empinfo.dto.EmpInfoImportRow;
import com.ait.hrm.empinfo.dto.EmpInfoSearchRequest;
import com.ait.hrm.empinfo.dto.EmpInfoSearchRowDto;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;
import java.util.Map;

/**
 * Tra cứu thông tin nhân viên theo nhóm (/hrm/empinfo/*Search) + import Excel khen thưởng / kỷ luật / học vấn.
 * SQL port từ sqlEmpInfo.xml (dự án cũ) - xem HrEmpInfoSearchMapper.xml.
 */
@Mapper
public interface HrEmpInfoSearchMapper {

    List<EmpInfoSearchRowDto> selectEmergencyAddress(EmpInfoSearchRequest req);

    List<EmpInfoSearchRowDto> selectFamily(EmpInfoSearchRequest req);

    List<EmpInfoSearchRowDto> selectExperience(EmpInfoSearchRequest req);

    List<EmpInfoSearchRowDto> selectEducation(EmpInfoSearchRequest req);

    List<EmpInfoSearchRowDto> selectBid(EmpInfoSearchRequest req);

    List<EmpInfoSearchRowDto> selectGrade(EmpInfoSearchRequest req);

    List<EmpInfoSearchRowDto> selectAddress(EmpInfoSearchRequest req);

    List<EmpInfoSearchRowDto> selectRecognition(EmpInfoSearchRequest req);

    List<EmpInfoSearchRowDto> selectPunishment(EmpInfoSearchRequest req);

    List<EmpInfoSearchRowDto> selectRetire(EmpInfoSearchRequest req);

    /** PERSON_ID theo mã NV trong công ty hiện tại (bản cũ: sqlGetPersonId của import). */
    String selectPersonIdByEmpId(@Param("empId") String empId);

    int insertReward(EmpInfoImportRow row);

    int insertPunishment(EmpInfoImportRow row);

    int insertEducationTemp(EmpInfoImportRow row);

    /** Gọi HR_EMPLOYEE_INFO_IMP; param là Map để nhận tham số OUT "message". */
    void callPersonInfoImport(Map<String, Object> param);
}
