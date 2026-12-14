package com.ait.ar.attendanceSettings.dto;

import com.ait.sy.sys.dto.SyLanguageNameDto;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

/** Ca làm việc (AR_SHIFT010) cho màn viewShift - port getShiftList (sqlShift.xml). */
@Data
public class ArShiftSettingDto {
    private String shiftNo;
    private String shiftId;
    private String shiftName;
    /** Tính chất ca (SY_CODE 1439). */
    private String datatype;
    private String datatypeName;
    private BigDecimal deductTime;
    /** HH:MI */
    private String otTimeStart;
    /** Hình thái làm việc HHMM-HHMM (SHIFT_SHORTNAME). */
    private String shiftShortName;
    private List<SyLanguageNameDto> names;
    private List<ArShiftSettingParamDto> params;
}
