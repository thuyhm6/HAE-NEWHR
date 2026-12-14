package com.ait.ar.attendanceSettings.service;

import java.util.List;

import com.ait.ar.attendanceSettings.dto.ArFormulaCodeDto;
import com.ait.ar.attendanceSettings.dto.ArStaFormulaDto;
import com.ait.ar.attendanceSettings.dto.ArStaFormulaSaveRequest;
import com.ait.ar.attendanceSettings.dto.ArStaItemDto;

/** Công thức tổng hợp (AR_STA_FORMULAR) - màn viewSummaryFormula. */
public interface ArStaFormulaService {

    List<ArStaItemDto> getFormulaItems();

    List<ArStaFormulaDto> getFormulaList(String itemNo);

    ArStaFormulaDto getFormula(String formularNo);

    boolean saveFormula(ArStaFormulaSaveRequest request);

    boolean deleteFormula(String formularNo);

    List<ArFormulaCodeDto> getAttItems();

    List<ArFormulaCodeDto> getBasicInfos();

    List<ArFormulaCodeDto> getCodeNames();
}
