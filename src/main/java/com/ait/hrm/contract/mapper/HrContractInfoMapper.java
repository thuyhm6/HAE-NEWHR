package com.ait.hrm.contract.mapper;

import com.ait.hrm.contract.dto.HrContractInfoRowDto;
import com.ait.hrm.contract.dto.HrContractInfoSearchDto;
import com.ait.hrm.contract.dto.HrContractSignRequest;
import org.apache.ibatis.annotations.Mapper;

import java.util.List;

/**
 * Mapper các màn hình hợp đồng port từ sqlContractInfo.xml (dự án cũ).
 */
@Mapper
public interface HrContractInfoMapper {

    /** Nhân viên chưa có hợp đồng (viewNOContractInfo). */
    List<HrContractInfoRowDto> selectNoContractList(HrContractInfoSearchDto params);

    /** Hợp đồng sắp hết hạn cần gia hạn (viewExpiredContract). */
    List<HrContractInfoRowDto> selectRenewContractList(HrContractInfoSearchDto params);

    /** Hợp đồng đang hiệu lực để thay đổi (viewContractChangeList). */
    List<HrContractInfoRowDto> selectContractChangeList(HrContractInfoSearchDto params);

    /** Tra cứu hợp đồng (viewContractInfoForSearch). */
    List<HrContractInfoRowDto> selectContractSearchList(HrContractInfoSearchDto params);

    /** Ký hợp đồng mới / gia hạn (insert HR_CONTRACT). */
    int insertContract(HrContractSignRequest.Item item);

    /** Thay đổi hợp đồng - bước 1: vô hiệu hợp đồng cũ (ACTIVITY = 0). */
    int deactivateContract(HrContractSignRequest.Item item);

    /** Thay đổi hợp đồng - bước 2: tạo bản ghi mới copy từ hợp đồng cũ với dữ liệu đã sửa. */
    int insertChangedContract(HrContractSignRequest.Item item);
}
