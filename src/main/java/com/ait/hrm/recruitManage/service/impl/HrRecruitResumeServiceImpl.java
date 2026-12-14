package com.ait.hrm.recruitManage.service.impl;

import com.ait.hrm.recruitManage.dto.HrEmpLookupDto;
import com.ait.hrm.recruitManage.dto.HrExperienceRowDto;
import com.ait.hrm.recruitManage.dto.HrExperienceSearchRequest;
import com.ait.hrm.recruitManage.dto.HrResumeInfoDto;
import com.ait.hrm.recruitManage.dto.HrResumeSaveRequest;
import com.ait.hrm.recruitManage.mapper.HrRecruitResumeMapper;
import com.ait.hrm.recruitManage.service.HrRecruitResumeService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Port từ RecruitManageCtroller/RecruitManageSerImpl dự án cũ:
 * viewResumeList, addResumeInfo, deleteResumeInfo, viewExperienceList.
 */
@Service
public class HrRecruitResumeServiceImpl implements HrRecruitResumeService {

    private static final Logger log = LoggerFactory.getLogger(HrRecruitResumeServiceImpl.class);

    /** ACTIVITY = 1: quyết định đã xác nhận (Action Completed) - không cho sửa/xoá. */
    private static final String ACTIVITY_COMPLETED = "1";

    @Autowired
    private HrRecruitResumeMapper mapper;

    @Override
    @Transactional(readOnly = true)
    public List<HrResumeInfoDto> getResumeList(HrResumeInfoDto filter) {
        HrResumeInfoDto safe = filter == null ? new HrResumeInfoDto() : filter;
        log.info("getResumeList startDate={}, endDate={}, registerType={}, activity={}",
                safe.getStartDate(), safe.getEndDate(), safe.getRegisterType(), safe.getActivity());
        try {
            return mapper.selectResumeList(safe);
        } catch (Exception e) {
            log.error("Failed to load resume list", e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Map<String, Object> saveResume(HrResumeSaveRequest request) {
        log.info("saveResume seq={}, registerType={}, registerDate={}",
                request.getSeq(), request.getRegisterType(), request.getRegisterDate());
        try {
            if (isBlank(request.getSeq())) {
                mapper.insertResume(request);
            } else {
                HrResumeInfoDto current = mapper.selectResumeBySeq(request.getSeq());
                if (current == null) {
                    return result(false, "common.noData", "Không có dữ liệu");
                }
                if (ACTIVITY_COMPLETED.equals(current.getActivity())) {
                    return result(false, "hrm.empinfo.ORDER_CONFIRMED_CONNOT_UPDATE.Z",
                            "Đã xác nhận quyết định, không thể sửa");
                }
                mapper.updateResume(request);
            }
            return result(true, "alert.message.add_success", "Thêm thành công!");
        } catch (Exception e) {
            log.error("Failed to save resume seq={}", request.getSeq(), e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Map<String, Object> deleteResume(String seq) {
        log.info("deleteResume seq={}", seq);
        try {
            HrResumeInfoDto current = mapper.selectResumeBySeq(seq);
            if (current == null) {
                return result(false, "common.noData", "Không có dữ liệu");
            }
            if (ACTIVITY_COMPLETED.equals(current.getActivity())) {
                return result(false, "hrm.empinfo.ORDER_CONFIRMED_CONNOT_DELETE.Z",
                        "Đã xác nhận quyết định, không thể xóa");
            }
            mapper.deleteResume(seq);
            return result(true, "alert.message.delete_success", "Xóa thành công!");
        } catch (Exception e) {
            log.error("Failed to delete resume seq={}", seq, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<HrExperienceRowDto> getExperienceList(HrExperienceSearchRequest request) {
        HrExperienceSearchRequest safe = request == null ? new HrExperienceSearchRequest() : request;
        log.info("getExperienceList personId={}, keyword={}, startDate={}, endDate={}, deptNo={}",
                safe.getPersonId(), safe.getKeyword(), safe.getStartDate(), safe.getEndDate(), safe.getDeptNo());
        try {
            return mapper.selectExperienceList(safe);
        } catch (Exception e) {
            log.error("Failed to load experience list", e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<HrEmpLookupDto> lookupEmployees(String keyword, String personId) {
        log.info("lookupEmployees keyword={}, personId={}", keyword, personId);
        try {
            return mapper.selectEmpLookup(trimToNull(keyword), trimToNull(personId));
        } catch (Exception e) {
            log.error("Failed to lookup employees keyword={}", keyword, e);
            throw e;
        }
    }

    private static Map<String, Object> result(boolean success, String messageKey, String message) {
        Map<String, Object> map = new HashMap<>();
        map.put("success", success);
        map.put("messageKey", messageKey);
        map.put("message", message);
        return map;
    }

    private static boolean isBlank(String s) {
        return s == null || s.trim().isEmpty();
    }

    private static String trimToNull(String s) {
        return isBlank(s) ? null : s.trim();
    }
}
