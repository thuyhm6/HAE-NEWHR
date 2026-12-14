package com.ait.org.orgManage.mapper;

import java.util.List;
import java.util.Map;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import com.ait.org.orgManage.dto.OrgChangeDetailDto;
import com.ait.org.orgManage.dto.OrgChartNodeDto;
import com.ait.org.orgManage.dto.OrgCodeOptionDto;
import com.ait.org.orgManage.dto.OrgDeptChangeDto;
import com.ait.org.orgManage.dto.OrgDeptHistoryDto;
import com.ait.org.orgManage.dto.OrgDeptInfoDto;
import com.ait.org.orgManage.dto.OrgDeptManagerCheckDto;
import com.ait.org.orgManage.dto.OrgEmpInfoDto;
import com.ait.org.orgManage.dto.OrgExperienceDto;
import com.ait.org.orgManage.dto.OrgPreExperienceDto;
import com.ait.org.orgManage.dto.OrgResumeSaveRequest;
import com.ait.org.orgManage.dto.OrgResumeDetailDto;
import com.ait.org.orgManage.dto.OrgResumeOptionDto;
import com.ait.org.orgManage.dto.OrgResumeProcessDto;

/**
 * Quy trình thay đổi tổ chức (phiên bản, quyết định, lịch sử thay đổi, kiểm tra thay đổi, lý lịch tổ chức) -
 * port các statement tương ứng trong sqlOrgManage.xml (OrgManageDaoImpl) dự án cũ.
 */
@Mapper
public interface OrgChangeProcessMapper {

    // ===== Phiên bản thay đổi =====
    List<OrgResumeOptionDto> selectResumeList();

    OrgResumeProcessDto selectResumeProcess(@Param("resumeNo") String resumeNo);

    String selectResumeActivity(@Param("resumeNo") String resumeNo);

    /** Gọi PKG_RESUME_PROCESS.PR_PROCESS_EXECUTE - param: resumeNo, type, message (OUT). */
    void callResumeProcessExecute(Map<String, Object> params);

    // ===== Dropdown =====
    List<OrgCodeOptionDto> selectResumeDeptList(@Param("resumeNo") String resumeNo);

    List<OrgCodeOptionDto> selectDeptList();

    List<OrgCodeOptionDto> selectCostCenterList();

    // ===== Kiểm tra quyết định (ORG_EXPERIRNCE_INSIDE) =====
    List<OrgExperienceDto> selectExperienceList(@Param("resumeNo") String resumeNo, @Param("deptNo") String deptNo,
            @Param("keyword") String keyword, @Param("experienceType") String experienceType);

    int updateExperience(@Param("seq") String seq, @Param("deptNo") String deptNo,
            @Param("experienceType") String experienceType, @Param("costCenter") String costCenter,
            @Param("remark") String remark);

    int deleteExperience(@Param("seq") String seq);

    // ===== Kiểm tra quyết định dự kiến (HR_EXPERIENCE_INSIDE) =====
    List<OrgPreExperienceDto> selectPreExperienceList(@Param("resumeNo") String resumeNo);

    int deletePreExperienceCopy(@Param("seq") String seq);

    int updatePreExperienceDept(@Param("seq") String seq, @Param("deptNo") String deptNo);

    int insertExperienceFromPre(@Param("resumeNo") String resumeNo, @Param("seq") String seq,
            @Param("deptNo") String deptNo);

    // ===== Lịch sử thay đổi =====
    List<OrgExperienceDto> selectEmpChangeList(@Param("resumeNo") String resumeNo);

    List<OrgDeptChangeDto> selectDeptChangeList(@Param("resumeNo") String resumeNo, @Param("flag") String flag,
            @Param("deptNo") String deptNo, @Param("experienceType") String experienceType);

    int updateDeptChangeRemark(@Param("seq") String seq, @Param("remark") String remark);

    // ===== Kiểm tra thay đổi =====
    List<OrgChangeDetailDto> selectChangeDetailOrgList(@Param("resumeNo") String resumeNo,
            @Param("deptNo") String deptNo);

    List<OrgChangeDetailDto> selectChangeDetailEmpList(@Param("resumeNo") String resumeNo,
            @Param("deptNo") String deptNo);

    // ===== Lý lịch tổ chức =====
    List<OrgDeptHistoryDto> selectDeptHistoryList(@Param("resumeNo") String resumeNo, @Param("deptNo") String deptNo);

    List<OrgDeptHistoryDto> selectDeptManagerHistoryList(@Param("resumeNo") String resumeNo,
            @Param("deptNo") String deptNo);

    // ===== Kiểm tra trưởng bộ phận =====
    List<OrgDeptManagerCheckDto> selectDeptManagerCheckList(@Param("resumeNo") String resumeNo,
            @Param("deptNo") String deptNo, @Param("keyword") String keyword, @Param("errorType") String errorType);

    int updateDeptManager(@Param("resumeNo") String resumeNo, @Param("deptNo") String deptNo,
            @Param("managerPersonId") String managerPersonId, @Param("isPartTime") String isPartTime);

    // ===== Danh sách yêu cầu thay đổi tổ chức (viewResumeList) =====
    List<OrgResumeDetailDto> selectResumeDetailList();

    OrgResumeDetailDto selectResumeBySeq(@Param("seq") String seq);

    /** Mã thay đổi mới GET_RESUME_NO(cpny,'O'). */
    String selectNextResumeNo();

    /** Số phiên bản chưa xác nhận (ACTIVITY <> 14013947, khác 0). */
    int countUnconfirmedResume();

    String selectNextResumeSeq();

    int insertResume(OrgResumeSaveRequest req);

    int updateResume(OrgResumeSaveRequest req);

    int deleteResume(@Param("seq") String seq);

    // ===== Tổ chức hiện tại / lịch sử / sơ đồ tổ chức =====
    List<OrgCodeOptionDto> selectCurrentOrgTree();

    List<OrgDeptInfoDto> selectCurrentOrgDetail(@Param("deptNo") String deptNo);

    List<OrgEmpInfoDto> selectCurrentOrgEmployees(@Param("deptNo") String deptNo);

    String selectHistoryResumeNo(@Param("resumeDate") String resumeDate);

    List<OrgCodeOptionDto> selectHistoryTree(@Param("resumeNo") String resumeNo);

    List<OrgDeptInfoDto> selectHistoryDeptInfo(@Param("resumeNo") String resumeNo, @Param("deptNo") String deptNo,
            @Param("sonFlag") String sonFlag);

    List<OrgEmpInfoDto> selectHistoryEmpList(@Param("resumeNo") String resumeNo, @Param("deptNo") String deptNo,
            @Param("sonFlag") String sonFlag);

    List<OrgDeptInfoDto> selectHistoryDeptList(@Param("resumeNo") String resumeNo);

    List<OrgChartNodeDto> selectOrgChart(@Param("deptNo") String deptNo);

    // ===== Biên soạn tổ chức (viewComposeOrg) =====
    com.ait.org.orgManage.dto.OrgComposeDeptDto selectComposeDept(@Param("resumeNo") String resumeNo, @Param("deptNo") String deptNo);

    List<OrgEmpInfoDto> selectComposeEmployees(@Param("resumeNo") String resumeNo, @Param("deptNo") String deptNo);

    int countResumeDept(@Param("resumeNo") String resumeNo, @Param("deptNo") String deptNo);

    int countManagerOtherDept(@Param("resumeNo") String resumeNo, @Param("deptNo") String deptNo,
            @Param("personId") String personId);

    int insertComposeDept(com.ait.org.orgManage.dto.OrgComposeSaveRequest req);

    int updateComposeDept(com.ait.org.orgManage.dto.OrgComposeSaveRequest req);

    /** PKG_RESUME_PROCESS.PR_DELETE_ORG - param: resumeNo, deptNo, message (OUT). */
    void callDeleteOrg(Map<String, Object> params);

    int moveComposeEmployees(@Param("resumeNo") String resumeNo, @Param("targetDeptNo") String targetDeptNo,
            @Param("personIds") List<String> personIds);

    List<OrgCodeOptionDto> selectSiblingDepts(@Param("resumeNo") String resumeNo, @Param("parentDeptNo") String parentDeptNo);

    int updateDeptOrderNo(@Param("resumeNo") String resumeNo, @Param("deptNo") String deptNo,
            @Param("orderNo") Integer orderNo);

    /** PKG_RESUME_PROCESS.PR_MERGE_ORG - param: resumeNo, upDeptNos, downDept, message (OUT). */
    void callMergeOrg(Map<String, Object> params);

    /** PKG_RESUME_PROCESS.PR_SPLIT_ORG - param: resumeNo, deptNo, empIds, type, message (OUT). */
    void callSplitOrg(Map<String, Object> params);

    List<OrgEmpInfoDto> selectSplitTemp(@Param("resumeNo") String resumeNo, @Param("deptNo") String deptNo);
}
