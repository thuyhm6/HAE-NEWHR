package com.ait.ar.attendanceMintenance.mapper;

import com.ait.ar.attendanceMintenance.dto.ArMacRecordEatDto;
import org.apache.ibatis.annotations.Mapper;

import java.util.List;
import java.util.Map;

@Mapper
public interface ArMacRecordEatMapper {

    int countList(ArMacRecordEatDto dto);

    List<ArMacRecordEatDto> selectListPage(ArMacRecordEatDto dto);

    List<ArMacRecordEatDto> selectListAll(ArMacRecordEatDto dto);

    /** Chèn 1 lượt quẹt (bỏ qua nếu trùng CARD_NO + R_TIME). Map: cardNo, employeeName, doorType, rTime, remark. */
    int insertFromDevice(Map<String, Object> param);

    /** Xóa bản ghi trùng lệch delVal phút (Map: delVal). */
    int deleteDuplicateRecord(Map<String, Object> param);

    /** Ghi SY_LOG_INFO (Map: typeName, remark, errorInfo). */
    int insertSyLogInfo(Map<String, Object> param);

    /** Gọi AR_INSERT_UPDATE_WITH_DATE cập nhật ngày công (Map: startTime, endTime yyyy-MM-dd). */
    void callUpdateAttendanceDate(Map<String, Object> param);
}
