package com.ait.ar.attendanceMintenance.mapper;

import com.ait.ar.attendanceMintenance.dto.ArCardRecordDto;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

@Mapper
public interface ArCardRecordMapper {

    int countList(ArCardRecordDto dto);

    java.util.List<ArCardRecordDto> selectListPage(ArCardRecordDto dto);

    ArCardRecordDto getByRecordNo(@Param("recordNo") Long recordNo);

    int insertRecord(ArCardRecordDto dto);

    int updateRecord(ArCardRecordDto dto);

    int deleteByRecordNo(@Param("recordNo") Long recordNo);

    // ===== Đọc dữ liệu quẹt thẻ từ máy chủ WACS (port từ ArReadCardSerImp.readMacRecordBJList dự án cũ) =====
    // cpnyId: null = LanguageParameterInterceptor tự lấy theo session; job nền không có session nên phải truyền rõ.

    /** Chèn bản ghi quẹt thẻ theo EMPID; cardTime dạng yyyy-MM-dd HH:mm:ss. Trả 1 nếu chèn mới. */
    int insertFromDeviceByEmpId(@Param("cardNo") String cardNo,
                                @Param("doorType") String doorType,
                                @Param("cardTime") String cardTime,
                                @Param("cpnyId") String cpnyId);

    /** Chèn bản ghi quẹt thẻ qua bảng thẻ liên kết AR_MAC_CARDS_LINK. Trả 1 nếu chèn mới. */
    int insertFromDeviceByCardLink(@Param("cardNo") String cardNo,
                                   @Param("doorType") String doorType,
                                   @Param("cardTime") String cardTime,
                                   @Param("cpnyId") String cpnyId);

    /** Số nhân viên ứng với mã thẻ (theo EMPID hoặc AR_MAC_CARDS_LINK). */
    int countEmployeeForCard(@Param("cardNo") String cardNo, @Param("cpnyId") String cpnyId);

    /** Ghi nhật ký đọc thẻ vào SY_LOG_INFO. */
    int insertSyLogInfo(@Param("typeName") String typeName,
                        @Param("remark") String remark,
                        @Param("errorInfo") String errorInfo,
                        @Param("cpnyId") String cpnyId);

    /** Gọi procedure AR_MAC_UPDATE_DOOR_TYPE() sau khi đọc thẻ. */
    void callUpdateMacDoorType();
}
