package com.ait.sy.loginInfo.mapper;

import java.util.List;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import com.ait.sy.loginInfo.dto.LoginInfoDto;
import com.ait.sy.loginInfo.dto.UserActionLogDto;
import com.ait.sy.loginInfo.dto.UserActionLogEntry;

/** SY_LOGIN_INFO + SY_USER_ACTION_LOG - xem LoginInfoMapper.xml. */
@Mapper
public interface LoginInfoMapper {

    List<LoginInfoDto> selectLoginInfoList(@Param("empKey") String empKey,
            @Param("fromDate") String fromDate,
            @Param("toDate") String toDate,
            @Param("ip") String ip,
            @Param("status") String status);

    LoginInfoDto selectLoginInfo(@Param("loginNo") Long loginNo);

    List<UserActionLogDto> selectActionLogList(@Param("loginNo") Long loginNo);

    /** LOGIN_INFO_SEQ.NEXTVAL (lấy riêng vì LanguageParameterInterceptor đổi tham số thành Map nên selectKey không ghi ngược). */
    Long selectNextLoginNo();

    int insertLoginInfo(@Param("loginNo") Long loginNo,
            @Param("personId") String personId,
            @Param("ip") String ip,
            @Param("sessionId") String sessionId,
            @Param("userAgent") String userAgent);

    int updateLogout(@Param("loginNo") Long loginNo, @Param("logoutType") String logoutType);

    int updateLastAccess(@Param("loginNo") Long loginNo);

    int insertActionLog(UserActionLogEntry entry);

    int deleteActionLogBefore(@Param("days") int days);
}
