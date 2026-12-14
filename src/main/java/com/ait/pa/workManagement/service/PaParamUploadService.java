package com.ait.pa.workManagement.service;

import com.ait.exception.BusinessException;
import com.ait.pa.workManagement.dto.PaParamUploadItemDto;
import com.ait.pa.workManagement.dto.PaParamUploadTempDto;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

/**
 * Import dữ liệu lương nhiều hạng mục (/pa/workManagement/viewPaParamDownloud) - port từ
 * viewPaParamSer (getPaInputItemParamList, cleanTempListById, checkTempListById, getImportCompareList,
 * getImportCompareNum, setPaParam) + ExcelExportCtroller#downloadPaExcelTemplate dự án cũ.
 */
public interface PaParamUploadService {

    List<PaParamUploadItemDto> getItemList();

    /** File mẫu wage_upload: sheet Template (dropdown hạng mục) + TemplateCode (danh mục hạng mục đã chọn). */
    XSSFWorkbook buildTemplate(List<String> paramItemNos);

    /**
     * Đọc file vào PA_PARAM_DATA_TEMP rồi gọi PA_CHECK_PARAM_DATA_EXCEL_P.
     * Ném BusinessException nếu file có dòng thiếu dữ liệu bắt buộc (không ghi gì - giống bản cũ trả "có ô trống").
     */
    void importExcel(MultipartFile file) throws BusinessException;

    List<PaParamUploadTempDto> getTempList();

    int countTempError();

    /** Xác nhận: ghi PA_PARAM_DATA từ temp (khi không còn dòng lỗi) rồi xóa temp. Trả số dòng đã ghi. */
    int confirmImport() throws BusinessException;
}
