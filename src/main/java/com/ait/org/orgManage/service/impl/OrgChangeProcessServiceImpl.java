package com.ait.org.orgManage.service.impl;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ait.exception.BusinessException;
import com.ait.org.orgManage.dto.OrgChangeDetailDto;
import com.ait.org.orgManage.dto.OrgChartNodeDto;
import com.ait.org.orgManage.dto.OrgCodeOptionDto;
import com.ait.org.orgManage.dto.OrgComposeActionRequest;
import com.ait.org.orgManage.dto.OrgComposeDeptDto;
import com.ait.org.orgManage.dto.OrgComposeSaveRequest;
import com.ait.org.orgManage.dto.OrgDeptChangeDto;
import com.ait.org.orgManage.dto.OrgDeptChangeSaveRequest;
import com.ait.org.orgManage.dto.OrgDeptHistoryDto;
import com.ait.org.orgManage.dto.OrgDeptInfoDto;
import com.ait.org.orgManage.dto.OrgDeptManagerCheckDto;
import com.ait.org.orgManage.dto.OrgDeptManagerSaveRequest;
import com.ait.org.orgManage.dto.OrgEmpInfoDto;
import com.ait.org.orgManage.dto.OrgExperienceDto;
import com.ait.org.orgManage.dto.OrgExperienceSaveRequest;
import com.ait.org.orgManage.dto.OrgPreExperienceDto;
import com.ait.org.orgManage.dto.OrgPreExperienceSaveRequest;
import com.ait.org.orgManage.dto.OrgResumeDetailDto;
import com.ait.org.orgManage.dto.OrgResumeOptionDto;
import com.ait.org.orgManage.dto.OrgResumeSaveRequest;
import com.ait.org.orgManage.dto.OrgResumeProcessDto;
import com.ait.org.orgManage.mapper.OrgChangeProcessMapper;
import com.ait.org.orgManage.service.OrgChangeProcessService;

/** Xem OrgChangeProcessService - port từ OrgManageSerImpl/OrgManageDaoImpl dự án cũ. */
@Service
public class OrgChangeProcessServiceImpl implements OrgChangeProcessService {

    private static final Logger log = LoggerFactory.getLogger(OrgChangeProcessServiceImpl.class);

    @Autowired
    private OrgChangeProcessMapper mapper;

    @Override
    @Transactional(readOnly = true)
    public List<OrgResumeOptionDto> getResumeList() {
        try {
            return mapper.selectResumeList();
        } catch (Exception e) {
            log.error("Lỗi tải danh sách phiên bản thay đổi", e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public OrgResumeProcessDto getResumeProcess(String resumeNo) {
        try {
            return mapper.selectResumeProcess(resumeNo);
        } catch (Exception e) {
            log.error("Lỗi tải trạng thái quy trình resumeNo={}", resumeNo, e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public String executeResumeProcess(String resumeNo, String type) {
        log.info("Thực hiện quy trình thay đổi tổ chức resumeNo={} type={}", resumeNo, type);
        Map<String, Object> params = new HashMap<>();
        params.put("resumeNo", resumeNo);
        params.put("type", type);
        params.put("message", null);
        try {
            mapper.callResumeProcessExecute(params);
            Object message = params.get("message");
            log.info("Kết quả quy trình resumeNo={} type={} message={}", resumeNo, type, message);
            return message == null ? "" : message.toString();
        } catch (Exception e) {
            log.error("Lỗi thực hiện quy trình resumeNo={} type={}", resumeNo, type, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public boolean isResumeConfirmed(String resumeNo) {
        if (resumeNo == null || resumeNo.isEmpty()) {
            return false;
        }
        try {
            return ACTIVITY_CONFIRMED.equals(mapper.selectResumeActivity(resumeNo));
        } catch (Exception e) {
            log.error("Lỗi kiểm tra trạng thái phiên bản resumeNo={}", resumeNo, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<OrgCodeOptionDto> getResumeDeptList(String resumeNo) {
        try {
            return mapper.selectResumeDeptList(resumeNo);
        } catch (Exception e) {
            log.error("Lỗi tải phòng ban theo phiên bản resumeNo={}", resumeNo, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<OrgCodeOptionDto> getDeptList() {
        try {
            return mapper.selectDeptList();
        } catch (Exception e) {
            log.error("Lỗi tải danh sách phòng ban", e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<OrgCodeOptionDto> getCostCenterList() {
        try {
            return mapper.selectCostCenterList();
        } catch (Exception e) {
            log.error("Lỗi tải danh sách mã chi phí", e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<OrgExperienceDto> getExperienceList(String resumeNo, String deptNo, String keyword,
            String experienceType) {
        try {
            return mapper.selectExperienceList(trim(resumeNo), trim(deptNo), trim(keyword), trim(experienceType));
        } catch (Exception e) {
            log.error("Lỗi tải danh sách quyết định resumeNo={} deptNo={}", resumeNo, deptNo, e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int saveExperience(OrgExperienceSaveRequest request) throws BusinessException {
        assertNotConfirmed(request.getResumeNo());
        try {
            int updated = mapper.updateExperience(request.getSeq(), trim(request.getDeptNo()),
                    trim(request.getExperienceType()), trim(request.getCostCenter()), request.getRemark());
            log.info("Lưu quyết định seq={} updated={}", request.getSeq(), updated);
            return updated;
        } catch (Exception e) {
            log.error("Lỗi lưu quyết định seq={}", request.getSeq(), e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int deleteExperiences(String resumeNo, List<String> seqs) throws BusinessException {
        assertNotConfirmed(resumeNo);
        int total = 0;
        try {
            for (String seq : seqs) {
                total += mapper.deleteExperience(seq);
            }
            log.info("Xóa quyết định seqs={} deleted={}", seqs, total);
            return total;
        } catch (Exception e) {
            log.error("Lỗi xóa quyết định seqs={}", seqs, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<OrgPreExperienceDto> getPreExperienceList(String resumeNo) {
        try {
            return mapper.selectPreExperienceList(trim(resumeNo));
        } catch (Exception e) {
            log.error("Lỗi tải danh sách quyết định dự kiến resumeNo={}", resumeNo, e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int savePreExperiences(OrgPreExperienceSaveRequest request) throws BusinessException {
        assertNotConfirmed(request.getResumeNo());
        int total = 0;
        try {
            // Đúng thứ tự OrgManageDaoImpl#addPreExperirnceInsideInfo: xóa bản sao cũ -> cập nhật phòng ban
            // "Hiện tại" vào HR_EXPERIENCE_INSIDE -> chép lại sang ORG_EXPERIRNCE_INSIDE của phiên bản.
            for (OrgPreExperienceSaveRequest.Item item : request.getItems()) {
                String deptNo = trim(item.getDeptNo());
                mapper.deletePreExperienceCopy(item.getSeq());
                mapper.updatePreExperienceDept(item.getSeq(), deptNo);
                total += mapper.insertExperienceFromPre(request.getResumeNo(), item.getSeq(), deptNo);
            }
            log.info("Lưu quyết định dự kiến resumeNo={} inserted={}", request.getResumeNo(), total);
            return total;
        } catch (Exception e) {
            log.error("Lỗi lưu quyết định dự kiến resumeNo={}", request.getResumeNo(), e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<OrgExperienceDto> getEmpChangeList(String resumeNo) {
        try {
            return mapper.selectEmpChangeList(trim(resumeNo));
        } catch (Exception e) {
            log.error("Lỗi tải lịch sử thay đổi cá nhân resumeNo={}", resumeNo, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<OrgDeptChangeDto> getDeptChangeList(String resumeNo, String flag, String deptNo,
            String experienceType) {
        try {
            return mapper.selectDeptChangeList(trim(resumeNo), flag == null ? "1" : flag, trim(deptNo),
                    trim(experienceType));
        } catch (Exception e) {
            log.error("Lỗi tải lịch sử thay đổi phòng ban resumeNo={}", resumeNo, e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int saveDeptChangeRemarks(OrgDeptChangeSaveRequest request) throws BusinessException {
        assertNotConfirmed(request.getResumeNo());
        int total = 0;
        try {
            for (OrgDeptChangeSaveRequest.Item item : request.getItems()) {
                total += mapper.updateDeptChangeRemark(item.getSeq(), item.getRemark());
            }
            log.info("Lưu ghi chú thay đổi phòng ban resumeNo={} updated={}", request.getResumeNo(), total);
            return total;
        } catch (Exception e) {
            log.error("Lỗi lưu ghi chú thay đổi phòng ban resumeNo={}", request.getResumeNo(), e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<OrgChangeDetailDto> getChangeDetailOrgList(String resumeNo, String deptNo) {
        try {
            return mapper.selectChangeDetailOrgList(resumeNo, trim(deptNo));
        } catch (Exception e) {
            log.error("Lỗi tải kiểm tra thay đổi (tổ chức) resumeNo={} deptNo={}", resumeNo, deptNo, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<OrgChangeDetailDto> getChangeDetailEmpList(String resumeNo, String deptNo) {
        try {
            return mapper.selectChangeDetailEmpList(resumeNo, trim(deptNo));
        } catch (Exception e) {
            log.error("Lỗi tải kiểm tra thay đổi (cá nhân) resumeNo={} deptNo={}", resumeNo, deptNo, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<OrgDeptHistoryDto> getDeptHistoryList(String resumeNo, String deptNo, String cpnyId) {
        try {
            return mapper.selectDeptHistoryList(resumeNo, resolveDeptNo(deptNo, cpnyId));
        } catch (Exception e) {
            log.error("Lỗi tải lý lịch phòng ban resumeNo={} deptNo={}", resumeNo, deptNo, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<OrgDeptHistoryDto> getDeptManagerHistoryList(String resumeNo, String deptNo, String cpnyId) {
        try {
            return mapper.selectDeptManagerHistoryList(resumeNo, resolveDeptNo(deptNo, cpnyId));
        } catch (Exception e) {
            log.error("Lỗi tải lý lịch trưởng phòng resumeNo={} deptNo={}", resumeNo, deptNo, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<OrgDeptManagerCheckDto> getDeptManagerCheckList(String resumeNo, String deptNo, String keyword,
            String errorType) {
        try {
            return mapper.selectDeptManagerCheckList(trim(resumeNo), trim(deptNo), trim(keyword), trim(errorType));
        } catch (Exception e) {
            log.error("Lỗi tải kiểm tra trưởng bộ phận resumeNo={} deptNo={} errorType={}", resumeNo, deptNo,
                    errorType, e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int saveDeptManagers(OrgDeptManagerSaveRequest request) throws BusinessException {
        assertNotConfirmed(request.getResumeNo());
        int total = 0;
        try {
            for (OrgDeptManagerSaveRequest.Item item : request.getItems()) {
                String isPartTime = "1".equals(item.getIsPartTime()) ? "1" : "0";
                total += mapper.updateDeptManager(request.getResumeNo(), item.getDeptNo(),
                        trim(item.getManagerPersonId()), isPartTime);
            }
            log.info("Lưu trưởng bộ phận resumeNo={} updated={}", request.getResumeNo(), total);
            return total;
        } catch (Exception e) {
            log.error("Lỗi lưu trưởng bộ phận resumeNo={}", request.getResumeNo(), e);
            throw e;
        }
    }


    // ===== Danh sách yêu cầu thay đổi tổ chức (viewResumeList) =====

    @Override
    @Transactional(readOnly = true)
    public List<OrgResumeDetailDto> getResumeDetailList() {
        try {
            List<OrgResumeDetailDto> list = mapper.selectResumeDetailList();
            log.info("Tải danh sách yêu cầu thay đổi tổ chức size={}", list.size());
            return list;
        } catch (Exception e) {
            log.error("Lỗi tải danh sách yêu cầu thay đổi tổ chức", e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public Map<String, String> getNewResumeDefaults() {
        try {
            Map<String, String> result = new HashMap<>();
            result.put("no", mapper.selectNextResumeNo());
            result.put("changeDate", new SimpleDateFormat("dd/MM/yyyy").format(new Date()));
            log.info("Mã thay đổi mới={}", result.get("no"));
            return result;
        } catch (Exception e) {
            log.error("Lỗi lấy mã thay đổi tổ chức mới", e);
            throw e;
        }
    }

    /**
     * Đúng saveResumeInfo dự án cũ: thêm mới khi chưa có SEQ (bị chặn nếu còn phiên bản chưa hoàn thành),
     * cập nhật khi có SEQ (bị chặn nếu phiên bản đã xác nhận).
     */
    @Override
    @Transactional(rollbackFor = Exception.class)
    public String saveResume(OrgResumeSaveRequest request) throws BusinessException {
        String seq = trim(request.getSeq());
        request.setSeq(seq);
        request.setNo(trim(request.getNo()));
        request.setResumeName(trim(request.getResumeName()));
        request.setChangeReason(trim(request.getChangeReason()));
        request.setRemark(trim(request.getRemark()));
        request.setActivity(trim(request.getActivity()));
        if (seq == null) {
            if (mapper.countUnconfirmedResume() > 0) {
                throw new BusinessException("org.orgManage.COMPLETE_DELETE_THEN_ADD.Z",
                        "Không thể thêm mới vì tổ chức chưa hoàn thành thay đổi hoặc chưa xóa!");
            }
        } else {
            OrgResumeDetailDto current = mapper.selectResumeBySeq(seq);
            if (current == null) {
                throw new BusinessException("common.noData", "Không tìm thấy yêu cầu thay đổi tổ chức.");
            }
            if (ACTIVITY_CONFIRMED.equals(current.getActivity())) {
                throw new BusinessException("org.orgManage.ADD_NEW_ORGANIZATION.Z", "Thêm mới 1 tổ chức");
            }
            // updateResumeInfo cũ không cập nhật NO - giữ mã thay đổi đã có.
            request.setNo(current.getNo());
        }
        try {
            if (seq == null) {
                seq = mapper.selectNextResumeSeq();
                request.setSeq(seq);
                mapper.insertResume(request);
                log.info("Thêm yêu cầu thay đổi tổ chức no={}", request.getNo());
            } else {
                mapper.updateResume(request);
                log.info("Cập nhật yêu cầu thay đổi tổ chức seq={}", seq);
            }
            return seq;
        } catch (Exception e) {
            log.error("Lỗi lưu yêu cầu thay đổi tổ chức seq={} no={}", seq, request.getNo(), e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int deleteResume(String seq) throws BusinessException {
        OrgResumeDetailDto current = mapper.selectResumeBySeq(trim(seq));
        if (current == null) {
            throw new BusinessException("common.noData", "Không tìm thấy yêu cầu thay đổi tổ chức.");
        }
        if ("Y".equals(current.getIsCurrentOrg())) {
            throw new BusinessException("org.orgManage.ORGANIZATION.NOT.DELETE.Z", "Tổ chức hiện tại không thể xóa");
        }
        try {
            int count = mapper.deleteResume(current.getSeq());
            log.info("Xóa yêu cầu thay đổi tổ chức seq={} count={}", seq, count);
            return count;
        } catch (Exception e) {
            log.error("Lỗi xóa yêu cầu thay đổi tổ chức seq={}", seq, e);
            throw e;
        }
    }

    // ===== Tổ chức hiện tại (viewCurrentOrgInfo) =====

    @Override
    @Transactional(readOnly = true)
    public List<OrgCodeOptionDto> getCurrentOrgTree() {
        try {
            return mapper.selectCurrentOrgTree();
        } catch (Exception e) {
            log.error("Lỗi tải cây tổ chức hiện tại", e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public OrgDeptInfoDto getCurrentOrgDetail(String deptNo) {
        try {
            List<OrgDeptInfoDto> list = mapper.selectCurrentOrgDetail(trim(deptNo));
            return list.isEmpty() ? null : list.get(0);
        } catch (Exception e) {
            log.error("Lỗi tải thông tin phòng ban hiện tại deptNo={}", deptNo, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<OrgEmpInfoDto> getCurrentOrgEmployees(String deptNo) {
        try {
            return mapper.selectCurrentOrgEmployees(trim(deptNo));
        } catch (Exception e) {
            log.error("Lỗi tải nhân viên phòng ban hiện tại deptNo={}", deptNo, e);
            throw e;
        }
    }

    // ===== Tổ chức lịch sử (viewHistoryOrgInfo) =====

    /** Đúng OrgManageSerImpl#getHistoryResumneNo: chưa chọn ngày thì lấy ngày hôm nay. */
    @Override
    @Transactional(readOnly = true)
    public Map<String, String> getHistoryResumeNo(String resumeDate) {
        String date = trim(resumeDate);
        if (date == null) {
            date = new SimpleDateFormat("dd/MM/yyyy").format(new Date());
        }
        try {
            Map<String, String> result = new HashMap<>();
            result.put("resumeNo", mapper.selectHistoryResumeNo(date));
            result.put("resumeDate", date);
            log.info("Phiên bản tổ chức tại ngày {} = {}", date, result.get("resumeNo"));
            return result;
        } catch (Exception e) {
            log.error("Lỗi lấy phiên bản tổ chức lịch sử resumeDate={}", date, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<OrgCodeOptionDto> getHistoryTree(String resumeNo) {
        try {
            return mapper.selectHistoryTree(trim(resumeNo));
        } catch (Exception e) {
            log.error("Lỗi tải cây tổ chức lịch sử resumeNo={}", resumeNo, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<OrgDeptInfoDto> getHistoryDeptInfo(String resumeNo, String deptNo, String sonFlag) {
        try {
            return mapper.selectHistoryDeptInfo(trim(resumeNo), trim(deptNo), normalizeSonFlag(sonFlag));
        } catch (Exception e) {
            log.error("Lỗi tải thông tin phòng ban lịch sử resumeNo={} deptNo={}", resumeNo, deptNo, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<OrgEmpInfoDto> getHistoryEmpList(String resumeNo, String deptNo, String sonFlag) {
        try {
            return mapper.selectHistoryEmpList(trim(resumeNo), trim(deptNo), normalizeSonFlag(sonFlag));
        } catch (Exception e) {
            log.error("Lỗi tải nhân viên phòng ban lịch sử resumeNo={} deptNo={}", resumeNo, deptNo, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<OrgDeptInfoDto> getHistoryDeptList(String resumeNo) {
        try {
            return mapper.selectHistoryDeptList(trim(resumeNo));
        } catch (Exception e) {
            log.error("Lỗi tải danh sách phòng ban lịch sử resumeNo={}", resumeNo, e);
            throw e;
        }
    }

    // ===== Sơ đồ tổ chức (viewOrgInfo) =====

    @Override
    @Transactional(readOnly = true)
    public List<OrgChartNodeDto> getOrgChart(String deptNo) {
        try {
            List<OrgChartNodeDto> list = mapper.selectOrgChart(trim(deptNo));
            log.info("Tải sơ đồ tổ chức deptNo={} size={}", deptNo, list.size());
            return list;
        } catch (Exception e) {
            log.error("Lỗi tải sơ đồ tổ chức deptNo={}", deptNo, e);
            throw e;
        }
    }

    /** SON_FLAG bản cũ: '0' = gồm phòng ban con, còn lại = chỉ phòng ban hiện tại. */
    private static String normalizeSonFlag(String sonFlag) {
        return "0".equals(trim(sonFlag)) ? "0" : "1";
    }

    // ===== Biên soạn tổ chức (viewComposeOrg) =====

    @Override
    @Transactional(readOnly = true)
    public OrgComposeDeptDto getComposeDept(String resumeNo, String deptNo) {
        try {
            return mapper.selectComposeDept(trim(resumeNo), trim(deptNo));
        } catch (Exception e) {
            log.error("Lỗi tải phòng ban biên soạn resumeNo={} deptNo={}", resumeNo, deptNo, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<OrgEmpInfoDto> getComposeEmployees(String resumeNo, String deptNo) {
        try {
            return mapper.selectComposeEmployees(trim(resumeNo), trim(deptNo));
        } catch (Exception e) {
            log.error("Lỗi tải nhân viên phòng ban biên soạn resumeNo={} deptNo={}", resumeNo, deptNo, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public int countManagerOtherDept(String resumeNo, String deptNo, String personId) {
        if (trim(personId) == null) {
            return 0;
        }
        try {
            return mapper.countManagerOtherDept(trim(resumeNo), trim(deptNo), trim(personId));
        } catch (Exception e) {
            log.error("Lỗi kiểm tra trưởng phòng trùng resumeNo={} deptNo={} personId={}", resumeNo, deptNo,
                    personId, e);
            throw e;
        }
    }

    /** Đúng OrgManageDaoImpl#addOrgInfo (nhánh HAE/HTSV): thêm mới kiểm tra trùng mã phòng ban trong phiên bản. */
    @Override
    @Transactional(rollbackFor = Exception.class)
    public void saveComposeDept(OrgComposeSaveRequest request) throws BusinessException {
        assertNotConfirmed(request.getResumeNo());
        request.setDeptNo(trim(request.getDeptNo()));
        request.setParentDeptNo(trim(request.getParentDeptNo()));
        request.setOrgNameEng(trim(request.getOrgNameEng()));
        request.setOrgLevel(trim(request.getOrgLevel()));
        request.setManagerPersonId(trim(request.getManagerPersonId()));
        request.setIsPartTime("1".equals(request.getIsPartTime()) ? "1" : null);
        request.setDateCreated(trim(request.getDateCreated()));
        request.setCostCenter(trim(request.getCostCenter()));
        if (request.isNewDept() && mapper.countResumeDept(request.getResumeNo(), request.getDeptNo()) > 0) {
            throw new BusinessException("liang.alert.message.org.deptno_repeat", "Mã phòng ban đã tồn tại.");
        }
        try {
            if (request.isNewDept()) {
                mapper.insertComposeDept(request);
            } else {
                mapper.updateComposeDept(request);
            }
            log.info("Lưu phòng ban biên soạn resumeNo={} deptNo={} new={}", request.getResumeNo(),
                    request.getDeptNo(), request.isNewDept());
        } catch (Exception e) {
            log.error("Lỗi lưu phòng ban biên soạn resumeNo={} deptNo={}", request.getResumeNo(),
                    request.getDeptNo(), e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public String deleteComposeDept(String resumeNo, String deptNo) throws BusinessException {
        assertNotConfirmed(resumeNo);
        Map<String, Object> params = new HashMap<>();
        params.put("resumeNo", trim(resumeNo));
        params.put("deptNo", trim(deptNo));
        params.put("message", null);
        try {
            mapper.callDeleteOrg(params);
            String message = params.get("message") == null ? "" : params.get("message").toString();
            log.info("Xóa phòng ban resumeNo={} deptNo={} message={}", resumeNo, deptNo, message);
            return message;
        } catch (Exception e) {
            log.error("Lỗi xóa phòng ban resumeNo={} deptNo={}", resumeNo, deptNo, e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int moveComposeEmployees(OrgComposeActionRequest request) throws BusinessException {
        assertNotConfirmed(request.getResumeNo());
        List<String> ids = cleanList(request.getIds());
        if (ids.isEmpty()) {
            throw new BusinessException("org.title.SELECT_ROMOVE_EMP", "Xin chọn nhân viên cần chuyển");
        }
        if (trim(request.getDeptNo()) == null) {
            throw new BusinessException("alert.trans.message.selectDept", "Xin chọn phòng ban");
        }
        try {
            int count = mapper.moveComposeEmployees(request.getResumeNo(), trim(request.getDeptNo()), ids);
            log.info("Chuyển {} NV sang phòng ban {} resumeNo={}", count, request.getDeptNo(), request.getResumeNo());
            return count;
        } catch (Exception e) {
            log.error("Lỗi chuyển nhân viên resumeNo={} target={}", request.getResumeNo(), request.getDeptNo(), e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<OrgCodeOptionDto> getSiblingDepts(String resumeNo, String parentDeptNo) {
        try {
            return mapper.selectSiblingDepts(trim(resumeNo), trim(parentDeptNo));
        } catch (Exception e) {
            log.error("Lỗi tải phòng ban cùng cấp resumeNo={} parent={}", resumeNo, parentDeptNo, e);
            throw e;
        }
    }

    /** Đúng OrgManageSerImpl#modifyOrgOrderNo: ORDERNO = vị trí (1..n) theo thứ tự gửi lên. */
    @Override
    @Transactional(rollbackFor = Exception.class)
    public int saveDeptOrder(OrgComposeActionRequest request) throws BusinessException {
        assertNotConfirmed(request.getResumeNo());
        List<String> deptNos = cleanList(request.getDeptNos());
        try {
            int total = 0;
            for (int i = 0; i < deptNos.size(); i++) {
                total += mapper.updateDeptOrderNo(request.getResumeNo(), deptNos.get(i), i + 1);
            }
            log.info("Sắp xếp {} phòng ban resumeNo={} parent={}", total, request.getResumeNo(),
                    request.getParentDeptNo());
            return total;
        } catch (Exception e) {
            log.error("Lỗi sắp xếp phòng ban resumeNo={}", request.getResumeNo(), e);
            throw e;
        }
    }

    /** Đúng OrgManageSerImpl#modifyOrgMerge: UP_DEPTNOS = danh sách phòng ban nguồn nối bằng dấu phẩy. */
    @Override
    @Transactional(rollbackFor = Exception.class)
    public String mergeDepts(OrgComposeActionRequest request) throws BusinessException {
        assertNotConfirmed(request.getResumeNo());
        List<String> sources = cleanList(request.getDeptNos());
        if (sources.size() < 2) {
            throw new BusinessException("org.title.SELECT_TWODEPT", "Xin chọn ít nhất 2 phòng ban");
        }
        if (trim(request.getDeptNo()) == null) {
            throw new BusinessException("org.title.SELECT_TARGETDEPT", "Xin chọn phòng ban đích");
        }
        Map<String, Object> params = new HashMap<>();
        params.put("resumeNo", request.getResumeNo());
        params.put("upDeptNos", String.join(",", sources));
        params.put("downDept", trim(request.getDeptNo()));
        params.put("message", null);
        try {
            mapper.callMergeOrg(params);
            String message = params.get("message") == null ? "" : params.get("message").toString();
            log.info("Gộp phòng ban {} -> {} resumeNo={} message={}", sources, request.getDeptNo(),
                    request.getResumeNo(), message);
            return message;
        } catch (Exception e) {
            log.error("Lỗi gộp phòng ban resumeNo={}", request.getResumeNo(), e);
            throw e;
        }
    }

    /**
     * Đúng OrgManageSerImpl#modifyOrgSplit: TYPE INIT/ADD/DELETE/MOVE/SAVE; EMPIDS dạng 'E1','E2' như JSP cũ gửi
     * (PR_SPLIT_ORG ghép trực tiếp vào câu IN) - chỉ nhận mã chữ/số để tránh chèn SQL.
     */
    @Override
    @Transactional(rollbackFor = Exception.class)
    public String splitDept(OrgComposeActionRequest request) throws BusinessException {
        assertNotConfirmed(request.getResumeNo());
        String type = trim(request.getType());
        if (type == null || !type.matches("INIT|ADD|DELETE|MOVE|SAVE")) {
            throw new BusinessException("INVALID_INPUT", "TYPE không hợp lệ");
        }
        StringBuilder empIds = new StringBuilder();
        for (String id : cleanList(request.getIds())) {
            if (!id.matches("[A-Za-z0-9_\\-]+")) {
                throw new BusinessException("INVALID_INPUT", "Mã nhân viên không hợp lệ: " + id);
            }
            if (empIds.length() > 0) {
                empIds.append(',');
            }
            empIds.append('\'').append(id).append('\'');
        }
        if ("MOVE".equals(type) && empIds.length() == 0) {
            throw new BusinessException("org.title.SELECT_ROMOVE_EMP", "Xin chọn nhân viên cần chuyển");
        }
        Map<String, Object> params = new HashMap<>();
        params.put("resumeNo", request.getResumeNo());
        params.put("deptNo", trim(request.getDeptNo()));
        params.put("empIds", empIds.length() == 0 ? null : empIds.toString());
        params.put("type", type);
        params.put("message", null);
        try {
            mapper.callSplitOrg(params);
            String message = params.get("message") == null ? "" : params.get("message").toString();
            log.info("Tách phòng ban type={} deptNo={} resumeNo={} message={}", type, request.getDeptNo(),
                    request.getResumeNo(), message);
            return message;
        } catch (Exception e) {
            log.error("Lỗi tách phòng ban type={} resumeNo={}", type, request.getResumeNo(), e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<OrgEmpInfoDto> getSplitTemp(String resumeNo, String deptNo) {
        if (trim(deptNo) == null) {
            return new java.util.ArrayList<>();
        }
        try {
            return mapper.selectSplitTemp(trim(resumeNo), trim(deptNo));
        } catch (Exception e) {
            log.error("Lỗi tải nhân viên tạm khi tách resumeNo={} deptNo={}", resumeNo, deptNo, e);
            throw e;
        }
    }

    private static List<String> cleanList(List<String> values) {
        List<String> out = new java.util.ArrayList<>();
        if (values != null) {
            for (String v : values) {
                String t = trim(v);
                if (t != null && !out.contains(t)) {
                    out.add(t);
                }
            }
        }
        return out;
    }
    /** Đúng OrgManageSerImpl#viewOrgInfoList: chưa chọn phòng ban thì lấy phòng ban gốc = phần sau dấu '_' cuối của CPNY_ID. */
    private String resolveDeptNo(String deptNo, String cpnyId) {
        String value = trim(deptNo);
        if (value != null) {
            return value;
        }
        if (cpnyId == null) {
            return null;
        }
        return cpnyId.substring(cpnyId.lastIndexOf('_') + 1);
    }

    private void assertNotConfirmed(String resumeNo) throws BusinessException {
        if (isResumeConfirmed(resumeNo)) {
            log.warn("Từ chối ghi dữ liệu vì phiên bản đã xác nhận resumeNo={}", resumeNo);
            throw new BusinessException("ORG_RESUME_CONFIRMED", "Phiên bản đã xác nhận, không thể chỉnh sửa.");
        }
    }

    private static String trim(String value) {
        if (value == null) {
            return null;
        }
        String t = value.trim();
        return t.isEmpty() ? null : t;
    }
}
