package com.ait.hrm.approve.mapper;

import com.ait.hrm.approve.dto.HrManageCountInfoDtos;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

@Mapper
public interface HrManageCountInfoMapper {

    int countList(HrManageCountInfoDtos.Filter filter);

    List<HrManageCountInfoDtos.Row> selectList(HrManageCountInfoDtos.Filter filter);

    // ===== Biểu mẫu cột (SY_USER_COLUMN_TEMPLATE) - luôn lọc theo người dùng hiện tại (#{adminID}) =====

    List<HrManageCountInfoDtos.ColumnTemplate> selectTemplates(@Param("pageCode") String pageCode);

    HrManageCountInfoDtos.ColumnTemplate selectTemplateByName(@Param("pageCode") String pageCode,
                                                              @Param("templateName") String templateName);

    HrManageCountInfoDtos.ColumnTemplate selectTemplateByNo(@Param("pageCode") String pageCode,
                                                            @Param("templateNo") Long templateNo);

    int insertTemplate(@Param("pageCode") String pageCode,
                       @Param("templateName") String templateName,
                       @Param("columnKeys") String columnKeys);

    int updateTemplateColumns(@Param("pageCode") String pageCode,
                              @Param("templateNo") Long templateNo,
                              @Param("columnKeys") String columnKeys);

    int deleteTemplate(@Param("pageCode") String pageCode, @Param("templateNo") Long templateNo);
}
