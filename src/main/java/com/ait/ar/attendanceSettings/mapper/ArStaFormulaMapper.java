package com.ait.ar.attendanceSettings.mapper;

import java.util.List;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import com.ait.ar.attendanceSettings.dto.ArFormulaCodeDto;
import com.ait.ar.attendanceSettings.dto.ArStaFormulaDto;
import com.ait.ar.attendanceSettings.dto.ArStaFormulaSaveRequest;
import com.ait.ar.attendanceSettings.dto.ArStaItemDto;

/** Công thức tổng hợp (AR_STA_FORMULAR) theo công ty đăng nhập. */
@Mapper
public interface ArStaFormulaMapper {

    /** Hạng mục tổng hợp đã có thông số (cây bên trái + danh sách công cụ "Tổng hợp chấm công"). */
    List<ArStaItemDto> selectFormulaItems();

    List<ArStaFormulaDto> selectFormulaList(@Param("itemNo") String itemNo);

    ArStaFormulaDto selectFormulaByNo(@Param("formularNo") String formularNo);

    int insertFormula(@Param("req") ArStaFormulaSaveRequest request);

    int updateFormula(@Param("req") ArStaFormulaSaveRequest request);

    int deleteFormula(@Param("formularNo") String formularNo);

    /** Hạng mục chấm công (code = ITEM_ID). */
    List<ArFormulaCodeDto> selectAttItems();

    /** Thông tin cơ bản nhân viên (code = DISTINCT_FIELD). */
    List<ArFormulaCodeDto> selectBasicInfos();

    /** Bảng mã -&gt; tên để hiển thị công thức (code đầy đủ ATT_ITEM.xxx / STA_ITEM.xxx). */
    List<ArFormulaCodeDto> selectCodeNames();
}
