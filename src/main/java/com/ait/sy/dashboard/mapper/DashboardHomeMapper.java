package com.ait.sy.dashboard.mapper;

import com.ait.sy.dashboard.dto.DashboardAffirmDto;
import com.ait.sy.dashboard.dto.DashboardAttendanceExDto;
import com.ait.sy.dashboard.dto.DashboardBirthdayDto;
import com.ait.sy.dashboard.dto.DashboardMeetingDto;
import com.ait.sy.dashboard.dto.DashboardNoticeDto;
import com.ait.sy.dashboard.dto.DashboardNoticeFileDto;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;
import java.util.Map;

/**
 * Truy vấn trang chủ ESS - port từ namespace "sys.login" (sqlLogin.xml) dự án cũ.
 * Các tham số cpnyId / adminID / lang do LanguageParameterInterceptor tự inject
 * vào Map params nên Java chỉ cần truyền Map rỗng (hoặc kèm tham số riêng).
 */
@Mapper
public interface DashboardHomeMapper {

    List<DashboardNoticeDto> selectNoticeList(Map<String, Object> params);

    List<DashboardBirthdayDto> selectBirthdayList(Map<String, Object> params);

    List<DashboardAffirmDto> selectNotAffirmList(Map<String, Object> params);

    List<DashboardAffirmDto> selectApprovalList(Map<String, Object> params);

    List<DashboardAffirmDto> selectNoticeedList(Map<String, Object> params);

    List<DashboardMeetingDto> selectMeetingList(Map<String, Object> params);

    List<DashboardAttendanceExDto> selectAttendanceExList(Map<String, Object> params);

    /** params.mode = 'COOR' (AR_SUPERVISOR_INFO) hoặc 'MANAGEMENT' (trưởng phòng theo cây phòng ban). */
    List<DashboardAttendanceExDto> selectAttendanceExCoorList(Map<String, Object> params);

    List<DashboardAttendanceExDto> selectAttendanceManageList(Map<String, Object> params);

    List<DashboardAttendanceExDto> selectOtManageList(Map<String, Object> params);

    DashboardNoticeDto selectNoticeById(@Param("id") String id);

    List<DashboardNoticeFileDto> selectNoticeFileList(@Param("id") String id);

    int updateAffirmReadFlag(@Param("seq") String seq);
}
