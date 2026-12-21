package com.ait.sy.dashboard.service.impl;

import com.ait.exception.BusinessException;
import com.ait.sy.dashboard.dto.DashboardBirthdayDto;
import com.ait.sy.dashboard.dto.DashboardHomeDto;
import com.ait.sy.dashboard.dto.DashboardNoticeDto;
import com.ait.sy.dashboard.mapper.DashboardHomeMapper;
import com.ait.sy.dashboard.service.DashboardHomeService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Trang chủ ESS - port từ LoginCtroller#loginHomePartner + LoginSerImpl (getNoticeList,
 * getBirthdayList, viewNotAffirm, viewApprovalInfo, viewNoticeedEmail, viewNoticeList,
 * viewAttendanceEx, viewAttendanceExCoor, viewAttendanceExManagement,
 * viewAttendanceManagement, viewOTManagement) dự án cũ.
 */
@Service
public class DashboardHomeServiceImpl implements DashboardHomeService {

    private static final Logger log = LoggerFactory.getLogger(DashboardHomeServiceImpl.class);

    public static final String ROLE_MY_HOME = "MyHome";
    public static final String ROLE_ADMINISTRATOR = "Administrator";
    public static final String ROLE_COORDINATOR = "Coordinator";
    public static final String ROLE_MANAGEMENT = "Management";
    private static final List<String> ROLE_GROUPS =
            Arrays.asList(ROLE_MY_HOME, ROLE_ADMINISTRATOR, ROLE_COORDINATOR, ROLE_MANAGEMENT);

    @Autowired
    private DashboardHomeMapper mapper;

    @Override
    @Transactional(readOnly = true)
    public DashboardHomeDto getHome(String roleGroup) {
        // Giống bản cũ: không truyền defaultRoleGroupName thì mặc định MyHome.
        String role = ROLE_GROUPS.contains(roleGroup) ? roleGroup : ROLE_MY_HOME;
        log.debug("Lấy dữ liệu trang chủ ESS, roleGroup={}", role);
        try {
            DashboardHomeDto dto = new DashboardHomeDto();
            dto.setRoleGroup(role);
            dto.setBirthdayList(mapper.selectBirthdayList(newParams()));
            dto.setNoticeList(mapper.selectNoticeList(newParams()));
            dto.setNotAffirmList(mapper.selectNotAffirmList(newParams()));
            dto.setApprovalList(mapper.selectApprovalList(newParams()));
            dto.setNoticeedList(mapper.selectNoticeedList(newParams()));
            dto.setMeetingList(mapper.selectMeetingList(newParams()));

            if (ROLE_MY_HOME.equals(role) || ROLE_ADMINISTRATOR.equals(role)) {
                dto.setAttendanceExList(mapper.selectAttendanceExList(newParams()));
            } else if (ROLE_COORDINATOR.equals(role)) {
                Map<String, Object> params = newParams();
                params.put("mode", "COOR");
                dto.setAttendanceExList(mapper.selectAttendanceExCoorList(params));
            } else {
                Map<String, Object> params = newParams();
                params.put("mode", "MANAGEMENT");
                dto.setAttendanceExList(mapper.selectAttendanceExCoorList(params));
                dto.setAttendanceManageList(mapper.selectAttendanceManageList(newParams()));
                dto.setOtManageList(mapper.selectOtManageList(newParams()));
            }
            return dto;
        } catch (Exception e) {
            log.error("Lỗi khi lấy dữ liệu trang chủ ESS (roleGroup={})", role, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public DashboardNoticeDto getNotice(String id) throws BusinessException {
        log.debug("Xem chi tiết thông báo id={}", id);
        try {
            DashboardNoticeDto notice = mapper.selectNoticeById(id);
            if (notice == null) {
                throw new BusinessException("dashboard.notice.notFound", "Không tìm thấy thông báo.");
            }
            notice.setFileList(mapper.selectNoticeFileList(id));
            return notice;
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            log.error("Lỗi khi lấy chi tiết thông báo id={}", id, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<DashboardBirthdayDto> getBirthdayList(String month, String keyword) {
        log.debug("Danh sách sinh nhật month={}, keyword={}", month, keyword);
        try {
            Map<String, Object> params = newParams();
            String m = month == null ? "" : month.trim();
            // Chỉ nhận tháng hợp lệ 1-12, ngược lại để trống -> SQL lấy tháng hiện tại.
            params.put("month", m.matches("^(0?[1-9]|1[0-2])$") ? m : null);
            params.put("keyword", keyword == null || keyword.trim().isEmpty() ? null : keyword.trim());
            return mapper.selectBirthdayList(params);
        } catch (Exception e) {
            log.error("Lỗi khi lấy danh sách sinh nhật (month={}, keyword={})", month, keyword, e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void markRead(String seq) {
        log.debug("Đánh dấu đã đọc SY_AFFIRM_EMAIL seq={}", seq);
        try {
            mapper.updateAffirmReadFlag(seq);
        } catch (Exception e) {
            log.error("Lỗi khi đánh dấu đã đọc SY_AFFIRM_EMAIL seq={}", seq, e);
            throw e;
        }
    }

    /** Map tham số rỗng - cpnyId/adminID/lang do LanguageParameterInterceptor inject. */
    private Map<String, Object> newParams() {
        return new HashMap<>();
    }
}
