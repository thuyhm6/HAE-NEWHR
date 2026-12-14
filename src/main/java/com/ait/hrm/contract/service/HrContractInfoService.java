package com.ait.hrm.contract.service;

import com.ait.exception.ValidationException;
import com.ait.hrm.contract.dto.HrContractInfoRowDto;
import com.ait.hrm.contract.dto.HrContractInfoSearchDto;
import com.ait.hrm.contract.dto.HrContractSignRequest;

import java.util.List;

/**
 * Nghiệp vụ 4 màn hình hợp đồng port từ ContractInfoSer (dự án cũ):
 * ký kết (viewNOContractInfo), gia hạn (viewExpiredContract),
 * thay đổi (viewContractChangeList), tra cứu (viewContractInfoForSearch).
 */
public interface HrContractInfoService {

    List<HrContractInfoRowDto> getNoContractList(HrContractInfoSearchDto params);

    List<HrContractInfoRowDto> getRenewContractList(HrContractInfoSearchDto params);

    List<HrContractInfoRowDto> getContractChangeList(HrContractInfoSearchDto params);

    List<HrContractInfoRowDto> getContractSearchList(HrContractInfoSearchDto params);

    /** Ký hợp đồng lần đầu (TOTAL_PERIOD = 1). */
    int signNewContracts(HrContractSignRequest request) throws ValidationException;

    /** Gia hạn hợp đồng (TOTAL_PERIOD = số lần client gửi lên). */
    int renewContracts(HrContractSignRequest request) throws ValidationException;

    /** Thay đổi hợp đồng: vô hiệu bản cũ + tạo bản mới. */
    int changeContracts(HrContractSignRequest request) throws ValidationException;
}
