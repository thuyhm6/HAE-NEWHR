package com.ait.hrm.recruit.mapper;

import java.util.List;
import java.util.Map;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import com.ait.hrm.recruit.dto.RecEmployeeDto;
import com.ait.hrm.recruit.dto.RecEmployeeSaveRequest;
import com.ait.hrm.recruit.dto.RecInterviewerDto;
import com.ait.hrm.recruit.dto.RecSearchRequest;

/**
 * Mapper các trang tuyển dụng /hrm/recruit/* - port từ sqlAddRecPageHub.xml, sqlResumeSelection.xml,
 * sqlResumeSearch.xml, sqlInterviewSchedule.xml, sqlInterviewProcess.xml, sqlRecHrConfirm.xml (dự án cũ).
 * cpnyId / adminID (personId) / adminIP / lang do LanguageParameterInterceptor tự inject.
 */
@Mapper
public interface HrRecruitMapper {

    // ───────────── addRecPageHub - nhập hồ sơ ứng viên ─────────────

    List<RecEmployeeDto> selectRecPageList(RecSearchRequest req);

    RecEmployeeDto selectRecPageInfo(@Param("recEmployeeNo") String recEmployeeNo);

    String nextRecEmployeeNo();

    int insertRecEmployee(@Param("rec") RecEmployeeSaveRequest rec);

    int updateRecEmployee(@Param("rec") RecEmployeeSaveRequest rec);

    int deactivateRecEmployee(@Param("recEmployeeNo") String recEmployeeNo);

    /** Upload CV hàng loạt: tên file (trước dấu chấm) = số CMND (addCVRecPage bản cũ). */
    int updateCvByCertNumber(@Param("certNumber") String certNumber,
                             @Param("filePath") String filePath,
                             @Param("fileName") String fileName);

    /** Xóa dòng rác không có họ tên (deleteRecPageList bản cũ). */
    int deleteEmptyRecEmployee();

    // ───────────── resumeSelection / resumeSearch ─────────────

    List<RecEmployeeDto> selectResumeSelectionList(RecSearchRequest req);

    int updateRecType(@Param("recEmployeeNo") String recEmployeeNo, @Param("recType") String recType);

    List<RecEmployeeDto> selectResumeSearchList(RecSearchRequest req);

    // ───────────── interviewSchedule ─────────────

    List<RecEmployeeDto> selectInterviewScheduleList(RecSearchRequest req);

    List<RecInterviewerDto> searchInterviewer(@Param("keyword") String keyword);

    String nextRecInterviewNo();

    int insertRecInterview(@Param("recInterviewNo") String recInterviewNo,
                           @Param("recEmployeeNo") String recEmployeeNo);

    int insertRecAffirm(@Param("recInterviewNo") String recInterviewNo,
                        @Param("affirmLevel") int affirmLevel,
                        @Param("affirmorId") String affirmorId);

    int updateRecScheduleFlag(@Param("recEmployeeNo") String recEmployeeNo,
                              @Param("interviewTime") String interviewTime,
                              @Param("interviewAddress") String interviewAddress);

    // ───────────── interviewProcess ─────────────

    List<RecEmployeeDto> selectInterviewProcessList(RecSearchRequest req);

    List<RecInterviewerDto> selectInterviewAffirmList(@Param("recInterviewNo") String recInterviewNo);

    int updateAffirm(@Param("recAffirmNo") String recAffirmNo,
                     @Param("affirmFlag") String affirmFlag,
                     @Param("remark") String remark,
                     @Param("score") String score);

    Integer isMaxAffirmLevel(@Param("recInterviewNo") String recInterviewNo);

    int updateInterviewStatus(@Param("recInterviewNo") String recInterviewNo,
                              @Param("affirmFlag") String affirmFlag);

    // ───────────── recHrConfirm ─────────────

    List<RecEmployeeDto> selectHrConfirmList(RecSearchRequest req);

    int updateFinalConfirm(@Param("recInterviewNo") String recInterviewNo,
                           @Param("affirmFlag") String affirmFlag,
                           @Param("remark") String remark);

    /** PKG_RECRUIT_MANAGE.HR_GET_EMP_NO - param: dateStarted, empType, OUT message. */
    void callGetEmpNo(Map<String, Object> param);

    String nextPersonId();

    int insertEmployeeRecruit(@Param("personId") String personId, @Param("empid") String empid);

    int updateEmployeeRecruitFromRec(@Param("personId") String personId,
                                     @Param("recInterviewNo") String recInterviewNo);

    int insertEducationRecruit(@Param("personId") String personId);

    int updateEducationRecruitFromRec(@Param("personId") String personId,
                                      @Param("recInterviewNo") String recInterviewNo);
}
