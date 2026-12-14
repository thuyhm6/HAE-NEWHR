package com.ait.hrm.recruitManage.service;

import com.ait.hrm.recruitManage.dto.HrEmpLookupDto;
import com.ait.hrm.recruitManage.dto.HrExperienceRowDto;
import com.ait.hrm.recruitManage.dto.HrExperienceSearchRequest;
import com.ait.hrm.recruitManage.dto.HrResumeInfoDto;
import com.ait.hrm.recruitManage.dto.HrResumeSaveRequest;

import java.util.List;
import java.util.Map;

/** Tổng hợp quyết định (viewResumeList) + Tra cứu quyết định (viewExperienceList). */
public interface HrRecruitResumeService {

    List<HrResumeInfoDto> getResumeList(HrResumeInfoDto filter);

    Map<String, Object> saveResume(HrResumeSaveRequest request);

    Map<String, Object> deleteResume(String seq);

    List<HrExperienceRowDto> getExperienceList(HrExperienceSearchRequest request);

    List<HrEmpLookupDto> lookupEmployees(String keyword, String personId);
}
