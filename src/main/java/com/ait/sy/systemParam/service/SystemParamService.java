package com.ait.sy.systemParam.service;

import java.util.List;
import java.util.Map;

import com.ait.exception.BusinessException;
import com.ait.exception.ValidationException;
import com.ait.sy.systemParam.dto.ConnectionTestRequest;
import com.ait.sy.systemParam.dto.SystemParamDto;
import com.ait.sy.systemParam.dto.SystemParamSaveRequest;

/** Tham số hệ thống (/sys/essParam/viewEssParamList) - áp dụng khi khởi động lại ứng dụng. */
public interface SystemParamService {

    List<SystemParamDto> getSystemParamList(String paramGroup) throws BusinessException;

    /** @return số tham số đã lưu */
    int saveSystemParams(SystemParamSaveRequest request) throws ValidationException, BusinessException;

    /** Kiểm tra kết nối máy chủ quẹt thẻ (SQL Server WISENET ACS). Trả success + message. */
    Map<String, Object> testCardConnection(ConnectionTestRequest request);

    /** Kiểm tra truy cập được 1 endpoint http(s) (Cleverse, MailService...). Trả success + message. */
    Map<String, Object> testUrl(ConnectionTestRequest request);
}
