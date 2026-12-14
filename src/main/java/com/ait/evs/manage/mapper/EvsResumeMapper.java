package com.ait.evs.manage.mapper;

import com.ait.evs.manage.dto.EvsResumeDto;
import com.ait.evs.manage.dto.EvsResumeFileDto;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;
import java.util.Map;

@Mapper
public interface EvsResumeMapper {
    List<EvsResumeDto> selectList(EvsResumeDto dto);
    EvsResumeDto selectOne(@Param("seq") String seq);
    String getNextSeq();
    void insert(EvsResumeDto dto);
    void update(EvsResumeDto dto);
    void delete(@Param("seq") String seq);
    List<EvsResumeDto> selectEvsResumeList(EvsResumeDto params);
    void callInitEvsParam(Map<String, Object> params);

    // ── File đính kèm (ESS_FILE, APPLY_TYPE = EVS_RESUME) ──
    List<EvsResumeFileDto> selectResumeFiles(@Param("seq") String seq);

    int deactivateResumeFile(@Param("seq") String seq, @Param("fileNo") String fileNo);
}
