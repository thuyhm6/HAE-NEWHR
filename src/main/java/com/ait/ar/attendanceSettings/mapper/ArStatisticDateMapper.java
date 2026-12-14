package com.ait.ar.attendanceSettings.mapper;

import com.ait.ar.attendanceSettings.dto.ArStatisticDateDto;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

/** AR_STATISTIC_DATE - port từ sqlCycle.xml (ar.cycle) dự án cũ. */
@Mapper
public interface ArStatisticDateMapper {

    List<ArStatisticDateDto> selectCycleList(@Param("statName") String statName);

    ArStatisticDateDto selectCycleByNo(@Param("statNo") String statNo);

    int insertCycle(@Param("statNo") String statNo, @Param("startDay") Integer startDay,
            @Param("endDay") Integer endDay, @Param("activity") Integer activity);

    int updateCycle(@Param("statNo") String statNo, @Param("startDay") Integer startDay,
            @Param("endDay") Integer endDay, @Param("activity") Integer activity);

    int deleteCycle(@Param("statNo") String statNo);

    /** Số tham số công ty đang dùng khoảng thời gian (checkCycleForDelete). */
    int countParamByStatNo(@Param("statNo") String statNo);
}
