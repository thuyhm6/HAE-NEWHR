package com.ait.sy.notice.service;

import java.util.List;

import org.springframework.web.multipart.MultipartFile;

import com.ait.exception.BusinessException;
import com.ait.exception.ValidationException;
import com.ait.sy.notice.dto.SyFeedbackComplaintDto;
import com.ait.sy.notice.dto.SyFeedbackComplaintSaveRequest;
import com.ait.sy.notice.dto.SyNoticeDto;
import com.ait.sy.notice.dto.SyNoticeSaveRequest;
import com.ait.sy.notice.dto.SyPersonalDataConfirmDto;

/** Port NoticeManageSer (dự án cũ) - thông báo, góp ý/khiếu nại, xác nhận dữ liệu cá nhân. */
public interface SyNoticeService {

    // ===== Thông báo =====
    List<SyNoticeDto> getNoticeList(String title, String content, String fromDate, String toDate, boolean activeOnly);

    SyNoticeDto getNotice(String id) throws BusinessException;

    void saveNotice(SyNoticeSaveRequest request);

    int deleteNotices(List<String> ids);

    void uploadNoticeFile(String id, MultipartFile file) throws ValidationException, BusinessException;

    void deleteNoticeFiles(List<String> fileNos);

    void addVideoView();

    // ===== Góp ý / khiếu nại =====
    void addFeedback(SyFeedbackComplaintSaveRequest request);

    List<SyFeedbackComplaintDto> getFeedbackList(String title, String feedbackType, String fromDate, String toDate);

    SyFeedbackComplaintDto getFeedback(String id) throws BusinessException;

    // ===== Xác nhận đồng ý xử lý dữ liệu cá nhân =====
    List<SyPersonalDataConfirmDto> getPersonalDataConfirmList(String key, String fromDate, String toDate);

    List<SyPersonalDataConfirmDto> getPersonalDataConfirmDetails(List<String> personIds);
}
