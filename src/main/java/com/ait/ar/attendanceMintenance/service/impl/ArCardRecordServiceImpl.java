package com.ait.ar.attendanceMintenance.service.impl;

import com.ait.ar.attendanceMintenance.dto.ArCardRecordDto;
import com.ait.ar.attendanceMintenance.mapper.ArCardRecordMapper;
import com.ait.ar.attendanceMintenance.service.ArCardRecordService;
import com.ait.sy.sys.dto.DataTablesResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Connection;
import com.ait.config.CardDeviceConnectionFactory;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.util.ArrayList;
import java.time.format.DateTimeFormatter;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class ArCardRecordServiceImpl implements ArCardRecordService {

    private static final Logger log = LoggerFactory.getLogger(ArCardRecordServiceImpl.class);
    private static final DateTimeFormatter DATE_FORMAT = DateTimeFormatter.ofPattern("yyyy-MM-dd");

    @Autowired
    private ArCardRecordMapper mapper;

    @Override
    public DataTablesResponse<ArCardRecordDto> getPageList(ArCardRecordDto dto) {
        try {
            if (dto == null) {
                dto = new ArCardRecordDto();
            }
            applyDefaultDateRange(dto);
            int total = mapper.countList(dto);
            List<ArCardRecordDto> data = total > 0
                    ? mapper.selectListPage(dto)
                    : Collections.emptyList();
            return new DataTablesResponse<>(dto.getDraw(), total, total, data);
        } catch (Exception e) {
            log.error("[ArCardRecordService] getPageList error", e);
            return new DataTablesResponse<>(dto != null ? dto.getDraw() : 1, "Lỗi hệ thống khi tải danh sách lịch sử ra vào.");
        }
    }

    @Override
    public ArCardRecordDto getByRecordNo(Long recordNo) {
        try {
            return mapper.getByRecordNo(recordNo);
        } catch (Exception e) {
            log.error("[ArCardRecordService] getByRecordNo error, recordNo={}", recordNo, e);
            return null;
        }
    }

    @Override
    @Transactional
    public Map<String, Object> insertRecord(ArCardRecordDto dto) {
        Map<String, Object> result = new HashMap<>();
        try {
            int rows = mapper.insertRecord(dto);
            if (rows > 0) {
                result.put("success", true);
                result.put("message", "Thêm bản ghi thành công.");
            } else {
                result.put("success", false);
                result.put("message", "Không thêm được bản ghi.");
            }
        } catch (Exception e) {
            log.error("[ArCardRecordService] insertRecord error", e);
            result.put("success", false);
            result.put("message", "Lỗi hệ thống khi thêm bản ghi: " + e.getMessage());
        }
        return result;
    }

    @Override
    @Transactional
    public Map<String, Object> updateRecord(ArCardRecordDto dto) {
        Map<String, Object> result = new HashMap<>();
        try {
            int rows = mapper.updateRecord(dto);
            if (rows > 0) {
                result.put("success", true);
                result.put("message", "Cập nhật bản ghi thành công.");
            } else {
                result.put("success", false);
                result.put("message", "Không tìm thấy bản ghi để cập nhật.");
            }
        } catch (Exception e) {
            log.error("[ArCardRecordService] updateRecord error", e);
            result.put("success", false);
            result.put("message", "Lỗi hệ thống khi cập nhật bản ghi: " + e.getMessage());
        }
        return result;
    }

    @Override
    @Transactional
    public Map<String, Object> deleteByRecordNo(Long recordNo) {
        Map<String, Object> result = new HashMap<>();
        try {
            int rows = mapper.deleteByRecordNo(recordNo);
            if (rows > 0) {
                result.put("success", true);
                result.put("message", "Xóa bản ghi thành công.");
            } else {
                result.put("success", false);
                result.put("message", "Không tìm thấy bản ghi để xóa.");
            }
        } catch (Exception e) {
            log.error("[ArCardRecordService] deleteByRecordNo error, recordNo={}", recordNo, e);
            result.put("success", false);
            result.put("message", "Lỗi hệ thống khi xóa bản ghi: " + e.getMessage());
        }
        return result;
    }

    /** Kết nối máy chủ quẹt thẻ – cấu hình card.device.* trong application.properties. */
    @Autowired
    private CardDeviceConnectionFactory cardDeviceConnectionFactory;

    private static final DateTimeFormatter CARD_TIME_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    /** Giá trị ghi SY_LOG_INFO – giữ nguyên như dự án cũ để báo cáo nhật ký cũ vẫn đọc được. */
    private static final String LOG_TYPE_NAME = "读取打卡记录";
    private static final String LOG_REMARK_OK = "读取成功";
    private static final String LOG_REMARK_FAIL = "读取失败";

    /**
     * Câu đọc quẹt thẻ trên máy chủ WACS – port nguyên văn từ ArReadCardSerImp.readMacRecordBJList(request)
     * dự án cũ (HAE gọi qua ArCardRecordCtroller#insertMacRecordListLGE): chỉ lấy các đầu đọc thuộc
     * DeviceIDX 2083..2086, giờ đổi từ UTC sang giờ máy chủ. Ngày truyền bằng tham số thay vì nối chuỗi.
     */
    private static final String DEVICE_SQL =
              " SELECT P.EmployeeNo, P.FirstName, CR.ReaderName,"
            + "        DATEADD(mi, DATEDIFF(mi, GETUTCDATE(), GETDATE()), E.OccuredDateTime) AS LocalDateTime,"
            + "        E.OccuredDateTime AS UTCDateTime"
            + "   FROM [WACS].[dbo].[C_PSN_CardHolder] P"
            + "   JOIN [WACS].[dbo].[T_EVENT_Access] E ON P.PSNID = E.PSNId"
            + "  RIGHT JOIN (SELECT DV.LoopID, DV.DeviceID, RD.ReaderID, RD.ReaderName"
            + "                FROM T_SYS_Device_DR_RD RD"
            + "                JOIN T_SYS_Device DV ON DV.DeviceIDX = RD.DeviceIDX"
            + "               WHERE RD.DeviceIDX IN ('2083','2084','2085','2086')) CR"
            + "     ON E.ControllerId = CR.LoopID AND E.BoardNo = CR.DeviceID AND E.IoIndex = CR.ReaderID"
            + "  WHERE DATEADD(mi, DATEDIFF(mi, GETUTCDATE(), GETDATE()), E.OccuredDateTime) >= ?"
            + "    AND DATEADD(mi, DATEDIFF(mi, GETUTCDATE(), GETDATE()), E.OccuredDateTime) <= ?"
            + "  ORDER BY LocalDateTime";

    /** 1 lượt quẹt đọc từ máy chủ WACS. */
    private static final class DeviceSwipe {
        final String cardNo;
        final String doorType;
        final String cardTime;

        DeviceSwipe(String cardNo, String doorType, String cardTime) {
            this.cardNo = cardNo;
            this.doorType = doorType;
            this.cardTime = cardTime;
        }
    }

    /**
     * Đọc dữ liệu quẹt thẻ – port từ ArReadCardSerImp.readMacRecordBJList(request) dự án cũ:
     * 1. Đọc lượt quẹt trên máy chủ WACS trong khoảng ngày (DEVICE_SQL).
     * 2. Mỗi lượt: chèn theo EMPID (readMacRecordHAEList) rồi theo thẻ liên kết AR_MAC_CARDS_LINK
     *    (readMacRecordHAEListFromCarkLink); trùng R_TIME + CARD_NO + PERSON_ID thì bỏ qua.
     * 3. Ghi SY_LOG_INFO (thành công/thất bại).
     * 4. Gọi procedure AR_MAC_UPDATE_DOOR_TYPE() để cập nhật AR_DATE_STR / DOOR_TYPE.
     */
    @Override
    @Transactional(rollbackFor = Exception.class)
    public Map<String, Object> importFromDevice(String fromDate, String toDate) {
        return importFromDevice(fromDate, toDate, null);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Map<String, Object> importFromDevice(String fromDate, String toDate, String cpnyId) {
        Map<String, Object> result = new HashMap<>();
        int total = 0, imported = 0, skipped = 0, notFound = 0;
        String today = LocalDate.now().format(DATE_FORMAT);
        String from = (fromDate == null || fromDate.trim().isEmpty()) ? today : fromDate.trim();
        String to   = (toDate == null || toDate.trim().isEmpty()) ? today : toDate.trim();
        log.info("[importFromDevice] Bắt đầu đọc dữ liệu quẹt thẻ từ máy chủ, fromDate={}, toDate={}, cpnyId={}",
                from, to, cpnyId != null ? cpnyId : "(theo session)");

        String logRemark = LOG_REMARK_OK;
        String logError = null;
        try {
            // 1. Đọc toàn bộ lượt quẹt rồi đóng kết nối SQL Server trước khi ghi Oracle
            List<DeviceSwipe> swipes = readSwipesFromDevice(from + " 00:00:00.000", to + " 23:59:59.999");
            total = swipes.size();

            // 2. Ghi vào AR_MAC_RECORDS_HAE
            for (DeviceSwipe s : swipes) {
                if (s.cardNo == null || s.cardTime == null) {
                    notFound++;
                    continue;
                }
                int rows = mapper.insertFromDeviceByEmpId(s.cardNo, s.doorType, s.cardTime, cpnyId);
                rows += mapper.insertFromDeviceByCardLink(s.cardNo, s.doorType, s.cardTime, cpnyId);
                if (rows > 0) {
                    imported++;
                } else if (mapper.countEmployeeForCard(s.cardNo, cpnyId) > 0) {
                    skipped++;
                } else {
                    notFound++;
                }
            }

            log.info("[importFromDevice] Hoàn tất: total={}, imported={}, skipped={}, notFound={}", total, imported, skipped, notFound);
            result.put("success", true);
            result.put("total", total);
            result.put("imported", imported);
            result.put("skipped", skipped);
            result.put("notFound", notFound);
            result.put("message", "Hoàn tất: " + imported + " bản ghi mới, " + skipped + " bỏ qua (trùng), " + notFound + " không tìm thấy nhân viên.");
        } catch (ClassNotFoundException e) {
            log.error("[importFromDevice] Không tìm thấy driver SQL Server", e);
            logRemark = LOG_REMARK_FAIL;
            logError = e.getMessage();
            result.put("success", false);
            result.put("message", "Không tìm thấy driver kết nối SQL Server.");
        } catch (Exception e) {
            log.error("[importFromDevice] Lỗi kết nối hoặc xử lý dữ liệu", e);
            logRemark = LOG_REMARK_FAIL;
            logError = e.getMessage();
            result.put("success", false);
            result.put("message", "Lỗi kết nối máy chủ quẹt thẻ: " + e.getMessage());
        }

        // 3. Nhật ký đọc thẻ (như bản cũ – lỗi ghi log không làm hỏng kết quả đọc)
        try {
            mapper.insertSyLogInfo(LOG_TYPE_NAME, logRemark, logError, cpnyId);
        } catch (Exception e) {
            log.error("[importFromDevice] Lỗi ghi SY_LOG_INFO", e);
        }

        // 4. Cập nhật AR_DATE_STR / DOOR_TYPE bằng procedure (bản cũ luôn gọi sau khi đọc)
        try {
            mapper.callUpdateMacDoorType();
        } catch (Exception e) {
            log.error("[importFromDevice] Lỗi gọi procedure AR_MAC_UPDATE_DOOR_TYPE", e);
            if (Boolean.TRUE.equals(result.get("success"))) {
                result.put("message", result.get("message") + " (Lỗi cập nhật ngày chấm công: " + e.getMessage() + ")");
            }
        }
        return result;
    }

    /** Đọc các lượt quẹt trên máy chủ WACS trong khoảng [fromDatetime, toDatetime]. */
    private List<DeviceSwipe> readSwipesFromDevice(String fromDatetime, String toDatetime)
            throws ClassNotFoundException, java.sql.SQLException {
        List<DeviceSwipe> list = new ArrayList<>();
        try (Connection conn = cardDeviceConnectionFactory.getConnection();
             PreparedStatement ps = conn.prepareStatement(DEVICE_SQL)) {
            ps.setString(1, fromDatetime);
            ps.setString(2, toDatetime);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    String empId = rs.getString("EmployeeNo");
                    Timestamp tsLocal = rs.getTimestamp("LocalDateTime");
                    list.add(new DeviceSwipe(
                            empId != null ? empId.trim() : null,
                            resolveDoorType(rs.getString("ReaderName")),
                            // Giữ đến giây như bản cũ (TO_TIMESTAMP ... 'YYYY-MM-DD HH24:MI:SS')
                            tsLocal != null ? tsLocal.toLocalDateTime().format(CARD_TIME_FMT) : null));
                }
            }
        }
        log.info("[importFromDevice] Đọc được {} lượt quẹt từ máy chủ WACS", list.size());
        return list;
    }

    /**
     * Xác định cửa vào/ra từ tên đầu đọc (ReaderName) của máy chủ quẹt thẻ.
     * Port từ ArReadCardSerImp.readMacRecordHAEList() dự án cũ: chứa "Entry" → IN, chứa "Exit" → OUT
     * (phân biệt hoa thường, ưu tiên Entry), còn lại để trống (Oracle lưu NULL).
     */
    static String resolveDoorType(String readerName) {
        if (readerName == null) {
            return "";
        }
        if (readerName.contains("Entry")) {
            return "IN";
        }
        if (readerName.contains("Exit")) {
            return "OUT";
        }
        return "";
    }

    private void applyDefaultDateRange(ArCardRecordDto dto) {
        LocalDate today = LocalDate.now();
        if (dto.getFromDate() == null || dto.getFromDate().trim().isEmpty()) {
            dto.setFromDate(today.format(DATE_FORMAT));
        }
        if (dto.getToDate() == null || dto.getToDate().trim().isEmpty()) {
            dto.setToDate(today.format(DATE_FORMAT));
        }
    }
}
