package com.ait.pa.workManagement.mapper;

import com.ait.pa.workManagement.dto.PaParamUploadCodeDto;
import com.ait.pa.workManagement.dto.PaParamUploadItemDto;
import com.ait.pa.workManagement.dto.PaParamUploadTempDto;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

/**
 * Import dữ liệu lương theo nhiều hạng mục (/pa/workManagement/viewPaParamDownloud) - port từ
 * pa.viewpaparam.* (sqlViewPaParam.xml) và ExcelImportCtroller#importPARAMTemp dự án cũ.
 * Dữ liệu tạm PA_PARAM_DATA_TEMP phân theo CREATED_BY = adminID (personId) như bản cũ.
 */
@Mapper
public interface PaParamUploadMapper {

    List<PaParamUploadItemDto> selectItemList();

    List<PaParamUploadCodeDto> selectTemplateCodeList(@Param("paramItemNos") List<String> paramItemNos);

    int deleteTemp();

    int insertTemp(PaParamUploadTempDto row);

    void callCheckTemp();

    List<PaParamUploadTempDto> selectTempList();

    int countTempError();

    int insertParamDataFromTemp();
}
