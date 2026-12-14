package com.ait.ar.attendanceMintenance.service.impl;

import com.ait.ar.attendanceMintenance.dto.ArMacRecordEatDto;
import com.ait.ar.attendanceMintenance.mapper.ArMacRecordEatMapper;
import com.ait.ar.attendanceMintenance.service.ArMacRecordEatService;
import com.ait.config.CardDeviceConnectionFactory;
import com.ait.sy.sys.dto.DataTablesResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Quẹt thẻ suất ăn (AR_MAC_RECORDS_MEAL_HAE) - port từ ArCardRecordSer.getArCardRecordMealList /
 * ArReadCardSerImp.readMacRecordMealList dự án cũ.
 */
@Service
public class ArMacRecordEatServiceImpl implements ArMacRecordEatService {

    private static final Logger log = LoggerFactory.getLogger(ArMacRecordEatServiceImpl.class);
    private static final DateTimeFormatter DATE_FORMAT = DateTimeFormatter.ofPattern("yyyy-MM-dd");
    private static final DateTimeFormatter CARD_TIME_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    /** Giá trị ghi SY_LOG_INFO – giữ nguyên như dự án cũ. */
    private static final String LOG_TYPE_NAME = "读取打卡记录";
    private static final String LOG_REMARK_OK = "读取成功";
    private static final String LOG_REMARK_FAIL = "读取失败";

    /**
     * Câu đọc quẹt thẻ nhà ăn trên máy chủ WACS – port nguyên văn từ ArReadCardSerImp.readMacRecordMealList
     * dự án cũ (ControllerId 1014, BoardNo 0/1/9/10), ngày truyền bằng tham số thay vì nối chuỗi.
     */
    private static final String DEVICE_SQL =
              " SELECT E.ControllerId, P.EmployeeNo,"
            + "        CONCAT(P.FirstName, ' ', P.MiddleName, ' ', P.LastName) AS EmployeeName,"
            + "        DV.DeviceName,"
            + "        DATEADD(mi, DATEDIFF(mi, GETUTCDATE(), GETDATE()), E.OccuredDateTime) AS CheckInTime"
            + "   FROM dbo.T_EVENT_Access E"
            + "  INNER JOIN dbo.C_PSN_CardHolder P ON E.PSNID = P.PSNID"
            + "  INNER JOIN dbo.C_PSN_Department D ON P.DepartmentID = D.DEPID"
            + "  RIGHT JOIN dbo.T_SYS_Device DV ON E.BoardNo = DV.DeviceID AND E.ControllerId = DV.LoopID"
            + "   JOIN dbo.T_SYS_Device_DR DR ON DV.DeviceIDX = DR.DeviceIDX"
            + "  WHERE E.ControllerId = 1014 AND E.BoardNo IN (0, 1, 9, 10)"
            + "    AND DATEADD(mi, DATEDIFF(mi, GETUTCDATE(), GETDATE()), E.OccuredDateTime) >= ?"
            + "    AND DATEADD(mi, DATEDIFF(mi, GETUTCDATE(), GETDATE()), E.OccuredDateTime) <= ?";

    @Autowired
    private ArMacRecordEatMapper mapper;

    /** Kết nối máy chủ quẹt thẻ – cấu hình card.device.* trong application.properties. */
    @Autowired
    private CardDeviceConnectionFactory cardDeviceConnectionFactory;

    @Override
    @Transactional(readOnly = true)
    public DataTablesResponse<ArMacRecordEatDto> getPageList(ArMacRecordEatDto dto) {
        try {
            if (dto == null) {
                dto = new ArMacRecordEatDto();
            }
            applyDefaultDateRange(dto);
            int total = mapper.countList(dto);
            List<ArMacRecordEatDto> data = total > 0 ? mapper.selectListPage(dto) : Collections.emptyList();
            return new DataTablesResponse<>(dto.getDraw(), total, total, data);
        } catch (Exception e) {
            log.error("[ArMacRecordEatService] getPageList error", e);
            return new DataTablesResponse<>(dto != null ? dto.getDraw() : 1, "Lỗi hệ thống khi tải danh sách quẹt thẻ suất ăn.");
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<ArMacRecordEatDto> getExportList(ArMacRecordEatDto dto) {
        try {
            if (dto == null) {
                dto = new ArMacRecordEatDto();
            }
            applyDefaultDateRange(dto);
            return mapper.selectListAll(dto);
        } catch (Exception e) {
            log.error("[ArMacRecordEatService] getExportList error", e);
            return Collections.emptyList();
        }
    }

    /**
     * Đọc dữ liệu quẹt thẻ nhà ăn – port từ ArReadCardSerImp.readMacRecordMealList dự án cũ:
     * 1. Đọc lượt quẹt trên máy chủ WACS. 2. Chèn AR_MAC_RECORDS_MEAL_HAE (bỏ trùng).
     * 3. Ghi SY_LOG_INFO. 4. Xóa bản ghi lệch -3..3 phút. 5. Gọi AR_INSERT_UPDATE_WITH_DATE.
     */
    @Override
    @Transactional(rollbackFor = Exception.class)
    public Map<String, Object> importFromDevice(String fromDate, String toDate) {
        Map<String, Object> result = new HashMap<>();
        String today = LocalDate.now().format(DATE_FORMAT);
        String from = (fromDate == null || fromDate.trim().isEmpty()) ? today : fromDate.trim();
        String to = (toDate == null || toDate.trim().isEmpty()) ? today : toDate.trim();
        log.info("[importMealFromDevice] Bắt đầu đọc dữ liệu suất ăn, fromDate={}, toDate={}", from, to);

        int total = 0, imported = 0, skipped = 0;
        String logRemark = LOG_REMARK_OK;
        String logError = null;
        try {
            List<Map<String, Object>> swipes = readSwipesFromDevice(from + " 00:00:00.000", to + " 23:59:59.999");
            total = swipes.size();
            for (Map<String, Object> s : swipes) {
                if (mapper.insertFromDevice(s) > 0) {
                    imported++;
                } else {
                    skipped++;
                }
            }
            log.info("[importMealFromDevice] Hoàn tất: total={}, imported={}, skipped={}", total, imported, skipped);
            result.put("success", true);
            result.put("total", total);
            result.put("imported", imported);
            result.put("skipped", skipped);
            result.put("message", "Hoàn tất: " + imported + " bản ghi mới, " + skipped + " bỏ qua (trùng).");
        } catch (ClassNotFoundException e) {
            log.error("[importMealFromDevice] Không tìm thấy driver SQL Server", e);
            logRemark = LOG_REMARK_FAIL;
            logError = e.getMessage();
            result.put("success", false);
            result.put("message", "Không tìm thấy driver kết nối SQL Server.");
        } catch (Exception e) {
            log.error("[importMealFromDevice] Lỗi kết nối hoặc xử lý dữ liệu", e);
            logRemark = LOG_REMARK_FAIL;
            logError = e.getMessage();
            result.put("success", false);
            result.put("message", "Lỗi kết nối máy chủ suất ăn: " + e.getMessage());
        }

        // Nhật ký + hậu xử lý như bản cũ (lỗi ở bước này không làm hỏng kết quả đọc)
        try {
            Map<String, Object> logParam = new HashMap<>();
            logParam.put("typeName", LOG_TYPE_NAME);
            logParam.put("remark", logRemark);
            logParam.put("errorInfo", logError);
            mapper.insertSyLogInfo(logParam);

            for (int i = -3; i <= 3; i++) {
                Map<String, Object> delParam = new HashMap<>();
                delParam.put("delVal", i);
                mapper.deleteDuplicateRecord(delParam);
            }
            Map<String, Object> procParam = new HashMap<>();
            procParam.put("startTime", from);
            procParam.put("endTime", to);
            mapper.callUpdateAttendanceDate(procParam);
        } catch (Exception e) {
            log.error("[importMealFromDevice] Lỗi hậu xử lý (log / xóa trùng / AR_INSERT_UPDATE_WITH_DATE)", e);
            if (Boolean.TRUE.equals(result.get("success"))) {
                result.put("message", result.get("message") + " (Lỗi cập nhật ngày công: " + e.getMessage() + ")");
            }
        }
        return result;
    }

    /** Đọc các lượt quẹt nhà ăn trên máy chủ WACS trong khoảng [fromDatetime, toDatetime]. */
    private List<Map<String, Object>> readSwipesFromDevice(String fromDatetime, String toDatetime)
            throws ClassNotFoundException, java.sql.SQLException {
        List<Map<String, Object>> list = new ArrayList<>();
        try (Connection conn = cardDeviceConnectionFactory.getConnection();
             PreparedStatement ps = conn.prepareStatement(DEVICE_SQL)) {
            ps.setString(1, fromDatetime);
            ps.setString(2, toDatetime);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    String cardNo = rs.getString("EmployeeNo");
                    Timestamp ts = rs.getTimestamp("CheckInTime");
                    if (cardNo == null || ts == null) {
                        continue;
                    }
                    Map<String, Object> m = new HashMap<>();
                    m.put("cardNo", cardNo.trim());
                    m.put("employeeName", rs.getString("EmployeeName"));
                    m.put("doorType", rs.getString("ControllerId"));
                    m.put("remark", rs.getString("DeviceName"));
                    m.put("rTime", ts.toLocalDateTime().format(CARD_TIME_FMT));
                    list.add(m);
                }
            }
        }
        return list;
    }

    /** Không nhập mã/họ tên và không chọn ngày → mặc định hôm nay (như bản cũ). */
    private void applyDefaultDateRange(ArMacRecordEatDto dto) {
        boolean hasKeyword = dto.getKeyword() != null && !dto.getKeyword().trim().isEmpty();
        if (hasKeyword) {
            return;
        }
        String today = LocalDate.now().format(DATE_FORMAT);
        if (dto.getFromDate() == null || dto.getFromDate().trim().isEmpty()) {
            dto.setFromDate(today);
        }
        if (dto.getToDate() == null || dto.getToDate().trim().isEmpty()) {
            dto.setToDate(today);
        }
    }
}
