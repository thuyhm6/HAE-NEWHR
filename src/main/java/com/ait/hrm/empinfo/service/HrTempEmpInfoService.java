package com.ait.hrm.empinfo.service;

import com.ait.hrm.empinfo.dto.TempEmpInfoDto;
import com.ait.hrm.empinfo.dto.TempEmpInfoSaveRequest;
import com.ait.exception.BusinessException;
import com.ait.exception.ValidationException;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

/**
 * Sự việc đặc biệt (/hrm/empinfo/viewTempEmpInfoList) - port EmpInfoCtroller#viewTempEmpInfoList,
 * #addTempEmpInfo, #updateTempEmpInfoSpecial, #deleteSpecialMatter dự án cũ.
 */
public interface HrTempEmpInfoService {

    List<TempEmpInfoDto> getList(TempEmpInfoDto params);

    TempEmpInfoDto getDetail(String specialNo) throws BusinessException;

    /** Thêm mới (specialNo rỗng) hoặc sửa; trả về specialNo của bản ghi. */
    String save(TempEmpInfoSaveRequest request) throws BusinessException;

    int delete(List<String> specialNos);

    /** Lưu file đính kèm của bản ghi (ESS_FILE, APPLY_TYPE = hrSpecialMatter) như bản cũ. */
    void uploadFile(String specialNo, MultipartFile file) throws ValidationException, BusinessException;
}
