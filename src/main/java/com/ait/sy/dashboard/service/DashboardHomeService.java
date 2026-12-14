package com.ait.sy.dashboard.service;

import com.ait.exception.BusinessException;
import com.ait.sy.dashboard.dto.DashboardHomeDto;
import com.ait.sy.dashboard.dto.DashboardNoticeDto;

/** Trang chủ ESS sau đăng nhập - port từ LoginCtroller#loginHomePartner (login/main_partner.jsp) dự án cũ. */
public interface DashboardHomeService {

    /**
     * Toàn bộ dữ liệu trang chủ theo nhóm quyền.
     *
     * @param roleGroup MyHome (mặc định) | Administrator | Coordinator | Management
     */
    DashboardHomeDto getHome(String roleGroup);

    /** Chi tiết 1 thông báo (kèm file đính kèm) - port từ NoticeManageCtroller#viewNotice. */
    DashboardNoticeDto getNotice(String id) throws BusinessException;

    /** Đánh dấu đã đọc 1 dòng SY_AFFIRM_EMAIL (READ_FLAG = 1). */
    void markRead(String seq);
}
