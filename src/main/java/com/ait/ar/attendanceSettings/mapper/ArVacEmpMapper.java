package com.ait.ar.attendanceSettings.mapper;

import com.ait.ar.attendanceSettings.dto.ArVacEmpDto;
import org.apache.ibatis.annotations.Mapper;

import java.util.List;
import java.util.Map;

@Mapper
public interface ArVacEmpMapper {
    List<ArVacEmpDto> selectVacEmpList(ArVacEmpDto params);

    /** Lưu Phép đặc biệt (ADD_VAC) + Ghi chú. Map: vacationNo, addVac, remark. */
    int updateVacEmpInfo(Map<String, Object> param);

    /** Thanh toán phép năm trước vào PA_PARAM_DATA. Map: clearYear, payScheduleNo. */
    int insertVacClearIntoPaParamData(Map<String, Object> param);

    /** Cập nhật MENT_VAC / LAST_YEAR_VAC sau khi thanh toán. Map: clearYear, payScheduleNo. */
    int updateVacEmpAfterClear(Map<String, Object> param);
}
