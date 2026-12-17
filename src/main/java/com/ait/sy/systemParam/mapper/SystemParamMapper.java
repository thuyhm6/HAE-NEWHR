package com.ait.sy.systemParam.mapper;

import java.util.List;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import com.ait.sy.systemParam.dto.SystemParamDto;

/** SY_SYSTEM_PARAM - xem SystemParamMapper.xml. */
@Mapper
public interface SystemParamMapper {

    List<SystemParamDto> selectSystemParamList(@Param("paramGroup") String paramGroup);

    SystemParamDto selectSystemParam(@Param("paramKey") String paramKey);

    /** updateValue = false: chỉ đổi USE_YN (tham số bí mật để trống ô mật khẩu). */
    int updateSystemParam(@Param("paramKey") String paramKey,
            @Param("paramValue") String paramValue,
            @Param("useYn") String useYn,
            @Param("updateValue") boolean updateValue);
}
