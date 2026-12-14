package com.ait.hrm.recruit.service;

import java.nio.file.Path;
import java.util.List;
import java.util.Map;

import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.web.multipart.MultipartFile;

import com.ait.exception.BusinessException;
import com.ait.exception.ValidationException;
import com.ait.hrm.recruit.dto.RecApprovalRequest;
import com.ait.hrm.recruit.dto.RecEmployeeDto;
import com.ait.hrm.recruit.dto.RecEmployeeSaveRequest;
import com.ait.hrm.recruit.dto.RecInterviewerDto;
import com.ait.hrm.recruit.dto.RecScheduleSaveRequest;
import com.ait.hrm.recruit.dto.RecSearchRequest;

/**
 * Nghiệp vụ tuyển dụng /hrm/recruit/* - port AddRecPageHubSer, ResumeSelectionSer, ResumeSearchSer,
 * InterviewScheduleSer, InterviewProcessSer, RecHrConfirmSer (dự án cũ).
 */
public interface HrRecruitService {

    // ── addRecPageHub ──
    List<RecEmployeeDto> getRecPageList(RecSearchRequest req);

    RecEmployeeDto getRecPageInfo(String recEmployeeNo) throws BusinessException;

    /** Thêm mới / cập nhật hồ sơ ứng viên, trả về REC_EMPLOYEE_NO. */
    String saveRecEmployee(RecEmployeeSaveRequest req) throws ValidationException;

    void deleteRecEmployee(String recEmployeeNo) throws ValidationException;

    /** Upload file CV đính kèm cho form (chưa gắn vào hồ sơ) - trả về filePath / fileName. */
    Map<String, String> uploadCvFile(MultipartFile file) throws ValidationException;

    /** Upload CV hàng loạt: tên file = số CMND; trả về số hồ sơ cập nhật + file không khớp. */
    Map<String, Object> uploadCvBatch(List<MultipartFile> files) throws ValidationException;

    /** Đường dẫn file CV của hồ sơ (để tải về). */
    Path resolveCvFile(String recEmployeeNo) throws BusinessException;

    XSSFWorkbook buildImportTemplate();

    int importRecEmployees(MultipartFile file) throws BusinessException;

    // ── resumeSelection / resumeSearch ──
    List<RecEmployeeDto> getResumeSelectionList(RecSearchRequest req);

    int updateRecType(List<String> recEmployeeNos, String recType);

    List<RecEmployeeDto> getResumeSearchList(RecSearchRequest req);

    // ── interviewSchedule ──
    List<RecEmployeeDto> getInterviewScheduleList(RecSearchRequest req);

    List<RecInterviewerDto> searchInterviewer(String keyword);

    int saveInterviewSchedule(RecScheduleSaveRequest req) throws ValidationException;

    // ── interviewProcess ──
    List<RecEmployeeDto> getInterviewProcessList(RecSearchRequest req);

    List<RecInterviewerDto> getInterviewAffirmList(String recInterviewNo);

    int approveInterview(RecApprovalRequest req);

    // ── recHrConfirm ──
    List<RecEmployeeDto> getHrConfirmList(RecSearchRequest req);

    int confirmHr(RecApprovalRequest req) throws BusinessException;
}
