package com.ait.ar.attendanceSettings.mapper;

import com.ait.ar.attendanceSettings.dto.ArStatisticDateParamDto;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

/** AR_STATISTIC_DATE_PARAM - port từ sqlCycle.xml (ar.cycle) dự án cũ. */
@Mapper
public interface ArStatisticDateParamMapper {

    List<ArStatisticDateParamDto> selectParamList(@Param("aliasName") String aliasName);

    ArStatisticDateParamDto selectParamByNo(@Param("paramNo") String paramNo);

    /** checkCycleUnique: cùng STAT_NO + CPNY_ID (loại trừ paramNo khi sửa). */
    int countDuplicate(@Param("statNo") String statNo, @Param("paramNo") String paramNo);

    int insertParam(@Param("statNo") String statNo, @Param("startDate") String startDate,
            @Param("endDate") String endDate, @Param("activity") Integer activity);

    int updateParam(@Param("paramNo") String paramNo, @Param("statNo") String statNo,
            @Param("startDate") String startDate, @Param("endDate") String endDate,
            @Param("activity") Integer activity);

    int deleteParam(@Param("paramNo") String paramNo);

    /** Tên công ty đăng nhập (ô công ty disabled trên form bản cũ). */
    String selectCurrentCompanyName();
}
