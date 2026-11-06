package com.ait.pa.salary.mapper;

import com.ait.pa.salary.dto.PaInputItemDataDto;
import com.ait.pa.salary.dto.PaParamDataTempDto;
import com.ait.pa.salary.dto.PaParamDistinctOptionDto;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;
import java.util.Map;

@Mapper
public interface PaInputItemDataMapper {

    List<PaInputItemDataDto> selectParamItemList(PaInputItemDataDto dto);

    /** Thông tin 1 hạng mục (DISTINCT_FIELD, DISTINCT_FIELD_2ND, DEFAULT_VAL...). */
    PaInputItemDataDto selectParamItemInfo(@Param("paramNo") String paramNo);

    long countParamDataList(PaInputItemDataDto dto);

    List<PaInputItemDataDto> selectParamDataListPage(PaInputItemDataDto dto);

    PaInputItemDataDto selectParamDataOne(@Param("paramDataNo") Long paramDataNo);

    void insertParamData(PaInputItemDataDto dto);

    void updateParamData(PaInputItemDataDto dto);

    void deleteParamData(@Param("paramDataNo") Long paramDataNo);

    // PA_PARAM_DATA_OTHER - hạng mục phân biệt theo chức danh/chức vụ/công ty...
    void insertParamDataOther(PaInputItemDataDto dto);

    void updateParamDataOther(PaInputItemDataDto dto);

    void deleteParamDataOther(@Param("paramDataNo") Long paramDataNo);

    /** Số bản ghi cùng hạng mục + cùng đối tượng bị chồng khoảng ngày với bản ghi paramDataNo. */
    int countOverlapById(@Param("person") boolean person, @Param("paramDataNo") Long paramDataNo);

    /** Số bản ghi cùng hạng mục + cùng đối tượng bị chồng khoảng ngày với bản ghi sắp thêm mới. */
    int countOverlapNew(PaInputItemDataDto dto);

    /** Sinh PA_PARAM_DATA_LIST cho hạng mục (procedure PA_PARAM_LIST_P). */
    void callParamListProc(@Param("paramNo") String paramNo);

    List<PaParamDistinctOptionDto> selectDistinctOptions(@Param("fieldId") String fieldId);

    // Import Excel -> PA_PARAM_DATA_TEMP
    void deleteParamDataTemp(Map<String, Object> params);

    void insertParamDataTemp(Map<String, Object> params);

    List<PaParamDataTempDto> selectParamDataTempList(PaParamDataTempDto dto);

    void callImportParamDataTemp(Map<String, Object> params);
}
