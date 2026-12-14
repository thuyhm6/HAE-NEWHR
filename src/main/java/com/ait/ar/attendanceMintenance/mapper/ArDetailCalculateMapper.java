package com.ait.ar.attendanceMintenance.mapper;

import com.ait.ar.attendanceMintenance.dto.ArDetailCalculateDto;
import com.ait.ar.attendanceMintenance.dto.ArSupervisorOptionDto;
import org.apache.ibatis.annotations.Mapper;

import java.util.List;

@Mapper
public interface ArDetailCalculateMapper {
    void callDetailCalculateProcedure(ArDetailCalculateDto params);

    List<ArSupervisorOptionDto> selectSupervisorList();
}
