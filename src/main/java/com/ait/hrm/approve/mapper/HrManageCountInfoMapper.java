package com.ait.hrm.approve.mapper;

import com.ait.hrm.approve.dto.HrManageCountInfoDtos;
import org.apache.ibatis.annotations.Mapper;

import java.util.List;

@Mapper
public interface HrManageCountInfoMapper {

    int countList(HrManageCountInfoDtos.Filter filter);

    List<HrManageCountInfoDtos.Row> selectList(HrManageCountInfoDtos.Filter filter);
}
