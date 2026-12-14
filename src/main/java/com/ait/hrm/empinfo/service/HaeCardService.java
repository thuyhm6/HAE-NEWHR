package com.ait.hrm.empinfo.service;

import com.ait.hrm.empinfo.dto.HaeCardDto;
import com.ait.hrm.empinfo.dto.HaeCardSearchDto;

import java.util.List;

/**
 * Thẻ nhân sự HAE (/hrm/empinfo/viewHAECardInfoList) - port từ EmpInfoSer#viewCardInfoList1 dự án cũ.
 */
public interface HaeCardService {

    /** Số thẻ tối đa trả về mỗi lần tra cứu (bản cũ không giới hạn - mỗi thẻ ~10 truy vấn). */
    int MAX_CARDS = 300;

    /** Danh sách nhân viên thỏa điều kiện (controller cắt còn MAX_CARDS trước khi dựng thẻ). */
    List<HaeCardDto.Employee> findEmployees(HaeCardSearchDto params);

    /** Dữ liệu đầy đủ của thẻ cho từng nhân viên. */
    List<HaeCardDto> buildCards(List<HaeCardDto.Employee> employees);
}
