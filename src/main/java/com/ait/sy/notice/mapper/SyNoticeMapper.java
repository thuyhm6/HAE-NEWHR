package com.ait.sy.notice.mapper;

import java.util.List;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import com.ait.sy.notice.dto.SyFeedbackComplaintDto;
import com.ait.sy.notice.dto.SyNoticeDto;
import com.ait.sy.notice.dto.SyNoticeFileDto;
import com.ait.sy.notice.dto.SyNoticeSaveRequest;
import com.ait.sy.notice.dto.SyPersonalDataConfirmDto;

/** Port namespace "sys.notice" (sqlNoticeInfo.xml) dự án cũ. */
@Mapper
public interface SyNoticeMapper {

    // ===== Thông báo =====
    List<SyNoticeDto> selectNoticeList(@Param("title") String title,
                                       @Param("content") String content,
                                       @Param("fromDate") String fromDate,
                                       @Param("toDate") String toDate,
                                       @Param("activeOnly") boolean activeOnly,
                                       @Param("superUser") boolean superUser);

    SyNoticeDto selectNoticeById(@Param("id") String id);

    List<SyNoticeFileDto> selectNoticeFiles(@Param("id") String id);

    String selectNoticeSeq();

    int insertNotice(@Param("id") String id, @Param("req") SyNoticeSaveRequest req);

    int updateNotice(@Param("req") SyNoticeSaveRequest req);

    int deleteNotice(@Param("id") String id);

    int deactivateNoticeFilesByNotice(@Param("id") String id);

    int deactivateNoticeFile(@Param("fileNo") String fileNo);

    /** Ghi lượt xem video hướng dẫn (SY_VIDEO_VIEW) - insert "addViewVideoCount" bản cũ. */
    int insertVideoView();

    /** Đếm nhóm quyền super user (authority.super.user) của người đăng nhập - AuthorityUtil#isSuperUser bản cũ. */
    int countUserRoleGroups(@Param("roleGroupIds") List<String> roleGroupIds);

    // ===== Góp ý / khiếu nại =====
    int insertFeedback(@Param("feedbackType") String feedbackType,
                       @Param("title") String title,
                       @Param("content") String content);

    List<SyFeedbackComplaintDto> selectFeedbackList(@Param("title") String title,
                                                    @Param("feedbackType") String feedbackType,
                                                    @Param("fromDate") String fromDate,
                                                    @Param("toDate") String toDate);

    SyFeedbackComplaintDto selectFeedbackById(@Param("id") String id);

    // ===== Xác nhận đồng ý xử lý dữ liệu cá nhân =====
    List<SyPersonalDataConfirmDto> selectPersonalDataConfirmList(@Param("key") String key,
                                                                 @Param("fromDate") String fromDate,
                                                                 @Param("toDate") String toDate);

    List<SyPersonalDataConfirmDto> selectPersonalDataConfirmDetails(@Param("personIds") List<String> personIds);
}
