package com.ait.org.orgManage.service;

import java.util.List;
import java.util.Map;

import com.ait.exception.BusinessException;

import com.ait.org.orgManage.dto.OrgChangeDetailDto;
import com.ait.org.orgManage.dto.OrgCodeOptionDto;
import com.ait.org.orgManage.dto.OrgDeptChangeDto;
import com.ait.org.orgManage.dto.OrgDeptChangeSaveRequest;
import com.ait.org.orgManage.dto.OrgDeptHistoryDto;
import com.ait.org.orgManage.dto.OrgExperienceDto;
import com.ait.org.orgManage.dto.OrgExperienceSaveRequest;
import com.ait.org.orgManage.dto.OrgPreExperienceDto;
import com.ait.org.orgManage.dto.OrgPreExperienceSaveRequest;
import com.ait.org.orgManage.dto.OrgResumeOptionDto;
import com.ait.org.orgManage.dto.OrgResumeProcessDto;

/** Quy trình thay đổi tổ chức - port từ OrgManageSer (OrgManageCtroller) dự án cũ. */
public interface OrgChangeProcessService {

    /** Mã trạng thái phiên bản đã xác nhận (không cho sửa/xóa/lưu). */
    String ACTIVITY_CONFIRMED = "14013947";

    List<OrgResumeOptionDto> getResumeList();

    OrgResumeProcessDto getResumeProcess(String resumeNo);

    /** Thực hiện 1 bước quy trình, trả về message của procedure ("OK" = thành công). */
    String executeResumeProcess(String resumeNo, String type);

    boolean isResumeConfirmed(String resumeNo);

    List<OrgCodeOptionDto> getResumeDeptList(String resumeNo);

    List<OrgCodeOptionDto> getDeptList();

    List<OrgCodeOptionDto> getCostCenterList();

    List<OrgExperienceDto> getExperienceList(String resumeNo, String deptNo, String keyword, String experienceType);

    int saveExperience(OrgExperienceSaveRequest request) throws BusinessException;

    int deleteExperiences(String resumeNo, List<String> seqs) throws BusinessException;

    List<OrgPreExperienceDto> getPreExperienceList(String resumeNo);

    int savePreExperiences(OrgPreExperienceSaveRequest request) throws BusinessException;

    List<OrgExperienceDto> getEmpChangeList(String resumeNo);

    List<OrgDeptChangeDto> getDeptChangeList(String resumeNo, String flag, String deptNo, String experienceType);

    int saveDeptChangeRemarks(OrgDeptChangeSaveRequest request) throws BusinessException;

    List<OrgChangeDetailDto> getChangeDetailOrgList(String resumeNo, String deptNo);

    List<OrgChangeDetailDto> getChangeDetailEmpList(String resumeNo, String deptNo);

    List<OrgDeptHistoryDto> getDeptHistoryList(String resumeNo, String deptNo, String cpnyId);

    List<OrgDeptHistoryDto> getDeptManagerHistoryList(String resumeNo, String deptNo, String cpnyId);

    List<com.ait.org.orgManage.dto.OrgDeptManagerCheckDto> getDeptManagerCheckList(String resumeNo, String deptNo,
            String keyword, String errorType);

    int saveDeptManagers(com.ait.org.orgManage.dto.OrgDeptManagerSaveRequest request) throws BusinessException;

    // ===== Danh sách yêu cầu thay đổi tổ chức (viewResumeList) =====
    List<com.ait.org.orgManage.dto.OrgResumeDetailDto> getResumeDetailList();

    /** Mã thay đổi mới + ngày hiện tại (DD/MM/YYYY) cho form thêm mới. */
    Map<String, String> getNewResumeDefaults();

    /** Thêm mới (seq rỗng) hoặc cập nhật; trả về SEQ bản ghi. */
    String saveResume(com.ait.org.orgManage.dto.OrgResumeSaveRequest request) throws BusinessException;

    int deleteResume(String seq) throws BusinessException;

    // ===== Tổ chức hiện tại (viewCurrentOrgInfo) =====
    List<OrgCodeOptionDto> getCurrentOrgTree();

    /** Thông tin phòng ban (deptNo rỗng = phòng ban gốc), null nếu không có. */
    com.ait.org.orgManage.dto.OrgDeptInfoDto getCurrentOrgDetail(String deptNo);

    List<com.ait.org.orgManage.dto.OrgEmpInfoDto> getCurrentOrgEmployees(String deptNo);

    // ===== Tổ chức lịch sử (viewHistoryOrgInfo) =====
    /** Phiên bản có hiệu lực tại ngày DD/MM/YYYY (rỗng = hôm nay): {resumeNo, resumeDate}. */
    Map<String, String> getHistoryResumeNo(String resumeDate);

    List<OrgCodeOptionDto> getHistoryTree(String resumeNo);

    List<com.ait.org.orgManage.dto.OrgDeptInfoDto> getHistoryDeptInfo(String resumeNo, String deptNo, String sonFlag);

    List<com.ait.org.orgManage.dto.OrgEmpInfoDto> getHistoryEmpList(String resumeNo, String deptNo, String sonFlag);

    List<com.ait.org.orgManage.dto.OrgDeptInfoDto> getHistoryDeptList(String resumeNo);

    // ===== Sơ đồ tổ chức (viewOrgInfo) =====
    List<com.ait.org.orgManage.dto.OrgChartNodeDto> getOrgChart(String deptNo);

    // ===== Biên soạn tổ chức (viewComposeOrg) =====
    /** Thông tin phòng ban (deptNo rỗng = phòng ban gốc của phiên bản), null nếu không có. */
    com.ait.org.orgManage.dto.OrgComposeDeptDto getComposeDept(String resumeNo, String deptNo);

    List<com.ait.org.orgManage.dto.OrgEmpInfoDto> getComposeEmployees(String resumeNo, String deptNo);

    /** Số phòng ban khác mà NV đang làm trưởng phòng (không kiêm nhiệm) - checkDeptManager bản cũ. */
    int countManagerOtherDept(String resumeNo, String deptNo, String personId);

    void saveComposeDept(com.ait.org.orgManage.dto.OrgComposeSaveRequest request) throws BusinessException;

    /** Trả về message của PR_DELETE_ORG ("OK" = thành công). */
    String deleteComposeDept(String resumeNo, String deptNo) throws BusinessException;

    int moveComposeEmployees(com.ait.org.orgManage.dto.OrgComposeActionRequest request) throws BusinessException;

    List<OrgCodeOptionDto> getSiblingDepts(String resumeNo, String parentDeptNo);

    int saveDeptOrder(com.ait.org.orgManage.dto.OrgComposeActionRequest request) throws BusinessException;

    String mergeDepts(com.ait.org.orgManage.dto.OrgComposeActionRequest request) throws BusinessException;

    String splitDept(com.ait.org.orgManage.dto.OrgComposeActionRequest request) throws BusinessException;

    List<com.ait.org.orgManage.dto.OrgEmpInfoDto> getSplitTemp(String resumeNo, String deptNo);
}
