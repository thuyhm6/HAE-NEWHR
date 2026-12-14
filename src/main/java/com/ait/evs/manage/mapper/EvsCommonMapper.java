package com.ait.evs.manage.mapper;

import com.ait.evs.manage.dto.EvsCodeOptionDto;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

/** Truy vấn dùng chung cho các màn hình /evs/manage/* (bộ lọc mã, phòng ban theo người đánh giá). */
@Mapper
public interface EvsCommonMapper {

    /** Mã EVS_PARAM (GROUP / FAMILY / LIST...) đang hoạt động của 1 đợt đánh giá. */
    List<EvsCodeOptionDto> selectParamCodes(@Param("resumeSeq") String resumeSeq,
                                            @Param("paramType") String paramType);

    /** Phòng ban của các đối tượng mà người đăng nhập là người đánh giá cấp affirmLevel. */
    List<EvsCodeOptionDto> selectAffirmDepts(@Param("resumeSeq") String resumeSeq,
                                             @Param("affirmLevel") String affirmLevel);
}
