package com.ait.pa.salary.service;

import com.ait.exception.BusinessException;
import com.ait.pa.salary.dto.PaInputItemDataDto;
import com.ait.pa.salary.dto.PaParamDataTempDto;
import com.ait.pa.salary.dto.PaParamDistinctOptionDto;
import com.ait.sy.sys.dto.DataTablesResponse;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

public interface PaInputItemDataService {

    List<PaInputItemDataDto> getParamItemList(PaInputItemDataDto dto);

    /** Thông tin hạng mục (DISTINCT_FIELD...) theo PARAM_NO. */
    PaInputItemDataDto getParamItemInfo(String paramNo);

    DataTablesResponse<PaInputItemDataDto> getPagedParamDataList(PaInputItemDataDto dto);

    /** Danh sách giá trị phân biệt (field1/field2) cho popup thêm mới hạng mục không theo nhân viên. */
    Map<String, List<PaParamDistinctOptionDto>> getDistinctOptions(String paramNo);

    /**
     * Lưu hàng loạt các dòng đã tick (START_DATE/END_DATE/RETURN_VALUE/REMARK).
     * Ném BusinessException (errorCode = messageKey) khi ngày không hợp lệ hoặc chồng khoảng ngày.
     */
    int batchUpdateParamData(String paramNo, List<PaInputItemDataDto> items) throws BusinessException;

    /** Xóa (mềm) hàng loạt các dòng đã tick. */
    int batchDeleteParamData(String paramNo, List<Long> paramDataNos);

    PaInputItemDataDto getParamDataOne(Long paramDataNo);

    void insertParamData(PaInputItemDataDto dto) throws BusinessException;

    void updateParamData(PaInputItemDataDto dto) throws BusinessException;

    void deleteParamData(Long paramDataNo);

    List<String> importParamDataExcel(String paramNo, MultipartFile file);

    List<PaParamDataTempDto> getParamDataTempList(PaParamDataTempDto dto);

    String saveParamDataTemp(String paramNo);
}
