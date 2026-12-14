package com.ait.ess.infoApplyLeave.mapper;

import com.ait.ess.infoApplyLeave.dto.EssCardApplyListDto;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;
import java.util.Map;

@Mapper
public interface EssCardApplyListMapper {
    List<EssCardApplyListDto> selectMyCardApplyList(EssCardApplyListDto dto);
    int countCancelableMyCardApply(@Param("applyNos") List<String> applyNos);
    int countLockedByArDetail(@Param("applyNos") List<String> applyNos);
    int countLockedByDeptManage(@Param("applyNos") List<String> applyNos);
    void callDeleteAttendanceExConfirm(Map<String, Object> params);
    int updateCancelCardApply(@Param("applyNo") String applyNo);
    int deleteSyAffirmEmailByApplyNo(@Param("applyNo") String applyNo);
    int updateArDetailActivityByPkNo(@Param("applyNo") String applyNo);
}
