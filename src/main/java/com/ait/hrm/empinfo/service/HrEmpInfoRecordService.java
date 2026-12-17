package com.ait.hrm.empinfo.service;

import com.ait.exception.BusinessException;
import com.ait.exception.ValidationException;
import com.ait.hrm.empinfo.dto.EmpInfoRecordDto;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

/**
 * Thêm / Sửa / Xóa bản ghi trên nhóm trang tra cứu thông tin nhân viên /hrm/empinfo/*Search
 * (emergencyAddress, family, experience, education, bid, address, recognition, punishment, language). Chức năng mới - dự án cũ các trang này chỉ tra cứu.
 */
public interface HrEmpInfoRecordService {

    /** Chi tiết 1 bản ghi để mở modal Sửa. */
    EmpInfoRecordDto getRecord(String kind, String recordNo) throws BusinessException;

    /**
     * Thêm (recordNo rỗng) hoặc Sửa. {@code file}: chỉ dùng cho ngoại ngữ (ESS_FILE 'hrLanguageLevel').
     *
     * @return recordNo của bản ghi đã lưu
     */
    String save(EmpInfoRecordDto dto, MultipartFile file) throws ValidationException, BusinessException;

    /** Xóa nhiều bản ghi; trả số bản ghi đã xóa. */
    int delete(String kind, List<String> recordNos) throws ValidationException, BusinessException;
}
