package com.ait.ess.viewDept.mapper;

import com.ait.ess.viewDept.dto.ArPersonalSelfDetailDto;
import com.ait.ess.viewDept.dto.ArPersonalSelfDto;
import com.ait.ess.viewDept.dto.ArPersonalSelfSumDto;
import org.apache.ibatis.annotations.Mapper;

import java.util.List;

@Mapper
public interface ArPersonalSelfMapper {
    List<ArPersonalSelfDto> selectSummaryList(ArPersonalSelfDto params);
    List<ArPersonalSelfDto> selectItemList();
    List<ArPersonalSelfSumDto> selectSummaryFixed(ArPersonalSelfSumDto params);
    List<ArPersonalSelfDetailDto> selectDetailList(ArPersonalSelfDetailDto params);
}
