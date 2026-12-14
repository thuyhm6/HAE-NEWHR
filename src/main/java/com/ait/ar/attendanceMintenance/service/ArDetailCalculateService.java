package com.ait.ar.attendanceMintenance.service;

import com.ait.ar.attendanceMintenance.dto.ArDetailCalculateDto;
import com.ait.ar.attendanceMintenance.dto.ArSupervisorOptionDto;

import java.util.List;

public interface ArDetailCalculateService {
    ArDetailCalculateDto runDetailCalculate(ArDetailCalculateDto params);

    List<ArSupervisorOptionDto> getSupervisorList();
}
