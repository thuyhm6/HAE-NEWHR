package com.ait.hrm.empinfo.mapper;

import com.ait.hrm.empinfo.dto.EmpInfoImportRow;
import com.ait.hrm.empinfo.dto.EmpInfoRecordDto;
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

    List<EmpInfoSearchRowDto> selectForeignLanguage(EmpInfoSearchRequest req);

    List<EmpInfoSearchRowDto> selectCompliance(EmpInfoSearchRequest req);

    /** PERSON_ID theo mã NV trong công ty hiện tại (bản cũ: sqlGetPersonId của import). */
    String selectPersonIdByEmpId(@Param("empId") String empId);

    int insertReward(EmpInfoImportRow row);

    int insertPunishment(EmpInfoImportRow row);

    int insertEducationTemp(EmpInfoImportRow row);

    /** Gọi HR_EMPLOYEE_INFO_IMP; param là Map để nhận tham số OUT "message". */
    void callPersonInfoImport(Map<String, Object> param);

    // ===================== Thêm / Sửa / Xóa (modal dùng chung theo kind) =====================

    /** Chi tiết 1 bản ghi (giá trị mã gốc) để mở modal Sửa; chỉ trong công ty hiện tại. */
    EmpInfoRecordDto selectRecord(@Param("kind") String kind, @Param("recordNo") String recordNo);

    String selectNextLanguageNo();

    int insertEmergencyAddressRecord(EmpInfoRecordDto dto);

    int updateEmergencyAddressRecord(EmpInfoRecordDto dto);

    int deleteEmergencyAddressRecord(@Param("recordNo") String recordNo);

    int insertFamilyRecord(EmpInfoRecordDto dto);

    int updateFamilyRecord(EmpInfoRecordDto dto);

    int deleteFamilyRecord(@Param("recordNo") String recordNo);

    int insertExperienceRecord(EmpInfoRecordDto dto);

    int updateExperienceRecord(EmpInfoRecordDto dto);

    int deleteExperienceRecord(@Param("recordNo") String recordNo);

    int insertEducationRecord(EmpInfoRecordDto dto);

    int updateEducationRecord(EmpInfoRecordDto dto);

    int deleteEducationRecord(@Param("recordNo") String recordNo);

    int insertBidRecord(EmpInfoRecordDto dto);

    int updateBidRecord(EmpInfoRecordDto dto);

    int deleteBidRecord(@Param("recordNo") String recordNo);

    int insertAddressRecord(EmpInfoRecordDto dto);

    int updateAddressRecord(EmpInfoRecordDto dto);

    int deleteAddressRecord(@Param("recordNo") String recordNo);

    int insertRecognitionRecord(EmpInfoRecordDto dto);

    int updateRecognitionRecord(EmpInfoRecordDto dto);

    int deleteRecognitionRecord(@Param("recordNo") String recordNo);

    int insertPunishmentRecord(EmpInfoRecordDto dto);

    int updatePunishmentRecord(EmpInfoRecordDto dto);

    int deletePunishmentRecord(@Param("recordNo") String recordNo);

    int insertLanguageRecord(EmpInfoRecordDto dto);

    int updateLanguageRecord(EmpInfoRecordDto dto);

    int deleteLanguageRecord(@Param("recordNo") String recordNo);

    // ===================== Chỉ sửa - trang hồ sơ /hrm/empinfo/viewPersonalInfo =====================

    int updateBasicInfoRecord(EmpInfoRecordDto dto);

    /** MERGE HR_PERSONAL_INFO (nhân viên chưa có dòng thông tin cá nhân thì thêm). */
    int mergePersonalInfoRecord(EmpInfoRecordDto dto);

    int updateTaxCode(EmpInfoRecordDto dto);

    int updateStartPointRecord(EmpInfoRecordDto dto);

    int updateContractRecord(EmpInfoRecordDto dto);

    int updateTrainingRecord(EmpInfoRecordDto dto);

    int updateSpecialMatterRecord(EmpInfoRecordDto dto);

    int updatePassportRecord(EmpInfoRecordDto dto);
}
