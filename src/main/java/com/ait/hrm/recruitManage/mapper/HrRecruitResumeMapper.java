package com.ait.hrm.recruitManage.mapper;

import com.ait.hrm.recruitManage.dto.HrEmpLookupDto;
import com.ait.hrm.recruitManage.dto.HrExperienceRowDto;
import com.ait.hrm.recruitManage.dto.HrExperienceSearchRequest;
import com.ait.hrm.recruitManage.dto.HrResumeInfoDto;
import com.ait.hrm.recruitManage.dto.HrResumeSaveRequest;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

/** Mapper cho viewResumeList (Tổng hợp quyết định) và viewExperienceList (Tra cứu quyết định). */
@Mapper
public interface HrRecruitResumeMapper {

    // ── HR_RECRUIT_REGISTER_INFO ──
    List<HrResumeInfoDto> selectResumeList(HrResumeInfoDto filter);

    HrResumeInfoDto selectResumeBySeq(@Param("seq") String seq);

    int insertResume(HrResumeSaveRequest request);

    int updateResume(HrResumeSaveRequest request);

    int deleteResume(@Param("seq") String seq);

    // ── HR_EXPERIENCE_INSIDE ──
    List<HrExperienceRowDto> selectExperienceList(HrExperienceSearchRequest request);

    List<HrEmpLookupDto> selectEmpLookup(@Param("keyword") String keyword, @Param("personId") String personId);
}
