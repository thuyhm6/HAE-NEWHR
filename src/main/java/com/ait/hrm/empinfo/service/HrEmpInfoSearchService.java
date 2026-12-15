package com.ait.hrm.empinfo.service;

import com.ait.exception.BusinessException;
import com.ait.hrm.empinfo.dto.EmpInfoSearchRequest;
import com.ait.hrm.empinfo.dto.EmpInfoSearchRowDto;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

/**
 * Tra cứu thông tin nhân viên theo nhóm (/hrm/empinfo/*Search) + bản mẫu / import Excel
 * (khen thưởng, kỷ luật, học vấn) - port EmpInfoCtroller / ExcelExportCtroller / ExcelImportCtroller dự án cũ.
 */
public interface HrEmpInfoSearchService {

    /** Các loại import hỗ trợ (theo trang). */
    String IMPORT_RECOGNITION = "recognition";
    String IMPORT_PUNISHMENT = "punishment";
    String IMPORT_EDUCATION = "education";

    List<EmpInfoSearchRowDto> search(EmpInfoSearchRequest req) throws BusinessException;

    /** File bản mẫu .xlsx cho loại import (recognition | punishment | education). */
    byte[] buildTemplate(String kind) throws BusinessException;

    /** Import Excel; trả Map success / messageKey / message / errors / count. */
    Map<String, Object> importExcel(String kind, MultipartFile file) throws BusinessException;
}
