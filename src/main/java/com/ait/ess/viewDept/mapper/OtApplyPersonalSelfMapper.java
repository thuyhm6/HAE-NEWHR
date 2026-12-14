package com.ait.ess.viewDept.mapper;

import com.ait.ess.viewDept.dto.OtApplyPersonalSelfDetailDto;
import com.ait.ess.viewDept.dto.OtApplyPersonalSelfDto;
import com.ait.ess.viewDept.dto.OtApplyPersonalSelfSumDto;
import org.apache.ibatis.annotations.Mapper;

import java.util.List;

@Mapper
public interface OtApplyPersonalSelfMapper {
    List<OtApplyPersonalSelfDto> selectSummaryList(OtApplyPersonalSelfDto params);
    List<OtApplyPersonalSelfDto> selectItemList();
    List<OtApplyPersonalSelfSumDto> selectSummaryFixed(OtApplyPersonalSelfSumDto params);
    List<OtApplyPersonalSelfDetailDto> selectDetailList(OtApplyPersonalSelfDetailDto params);
}
