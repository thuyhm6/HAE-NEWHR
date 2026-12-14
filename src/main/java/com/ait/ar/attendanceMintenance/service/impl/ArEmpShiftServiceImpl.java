package com.ait.ar.attendanceMintenance.service.impl;

import com.ait.ar.attendanceMintenance.dto.ArEmpCalendarDayDto;
import com.ait.ar.attendanceMintenance.dto.ArEmpCalendarMonthDto;
import com.ait.ar.attendanceMintenance.dto.ArEmpCalendarSaveRequest;
import com.ait.ar.attendanceMintenance.dto.ArEmpShiftExportDto;
import com.ait.ar.attendanceMintenance.dto.ArEmpShiftOptionDto;
import com.ait.ar.attendanceMintenance.dto.ArEmpShiftSaveRequest;
import com.ait.ar.attendanceMintenance.dto.ArShiftEmpDto;
import com.ait.ar.attendanceMintenance.mapper.ArEmpShiftMapper;
import com.ait.ar.attendanceMintenance.service.ArEmpShiftService;
import com.ait.exception.ValidationException;
import com.ait.util.I18nUtil;
import org.apache.poi.ss.usermodel.BorderStyle;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.FillPatternType;
import org.apache.poi.ss.usermodel.Font;
import org.apache.poi.ss.usermodel.IndexedColors;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class ArEmpShiftServiceImpl implements ArEmpShiftService {

    private static final Logger log = LoggerFactory.getLogger(ArEmpShiftServiceImpl.class);

    private static final DateTimeFormatter UI_DATE = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    /** Định dạng ngày truyền vào AR_ADD_SCHEDULE_P (bản cũ TO_CHAR(..., 'YYYY-MM-DD')). */
    private static final DateTimeFormatter PROC_DATE = DateTimeFormatter.ofPattern("yyyy-MM-dd");
    private static final DateTimeFormatter AR_DATE = DateTimeFormatter.ofPattern("yyyy/MM/dd");

    @Autowired
    private ArEmpShiftMapper mapper;

    // ======================= Xếp ca =======================

    @Override
    @Transactional(readOnly = true)
    public List<ArEmpShiftOptionDto> getShiftList(boolean orderByShortName) {
        try {
            Map<String, Object> params = new HashMap<>();
            params.put("orderByShortName", orderByShortName ? "Y" : "N");
            return mapper.selectShiftList(params);
        } catch (Exception e) {
            log.error("Lỗi tải danh sách ca làm", e);
            return Collections.emptyList();
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<ArEmpShiftOptionDto> getDynamicGroupList() {
        try {
            return mapper.selectDynamicGroupList(new HashMap<>());
        } catch (Exception e) {
            log.error("Lỗi tải danh sách nhóm động", e);
            return Collections.emptyList();
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<ArShiftEmpDto> getEmployeeList(String keyword, String deptNo, boolean includeLeft,
            String leftFromDate, String leftEndDate) {
        try {
            Map<String, Object> params = new HashMap<>();
            params.put("keyword", trimToNull(keyword));
            params.put("deptNo", trimToNull(deptNo));
            params.put("includeLeft", includeLeft ? "Y" : "N");
            params.put("leftFromDate", trimToNull(leftFromDate));
            params.put("leftEndDate", trimToNull(leftEndDate));
            return mapper.selectEmployeeList(params);
        } catch (Exception e) {
            log.error("Lỗi tìm nhân viên xếp ca keyword={}, deptNo={}", keyword, deptNo, e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Integer saveEmpShift(ArEmpShiftSaveRequest request) throws ValidationException {
        LocalDate from = parseUiDate(request.getFromDate());
        LocalDate to = parseUiDate(request.getToDate());
        if (from == null || to == null) {
            throw new ValidationException("ar.alert.message.viewCompanyCalendar.datenull",
                    "Thời gian bắt đầu hoặc kết thúc không được trống!");
        }
        if (from.isAfter(to)) {
            throw new ValidationException("ar.alert.message.viewCompanyCalendar.endafterstart",
                    "Thời gian kết thúc nên lớn hơn thời gian bắt đầu");
        }
        // Bản cũ nối mã ca theo thứ tự bằng dấu '-'.
        String shift = String.join("-", request.getShiftNos());

        Map<String, Object> base = new HashMap<>();
        base.put("fromDate", from.format(PROC_DATE));
        base.put("toDate", to.format(PROC_DATE));
        base.put("shift", shift);

        log.info("Xếp ca type={}, from={}, to={}, shift={}", request.getType(), from, to, shift);
        try {
            switch (request.getType()) {
                case "EMPLOYEE": {
                    List<String> personIds = request.getPersonIds();
                    if (personIds == null || personIds.isEmpty()) {
                        throw new ValidationException("ar.alert.message.addempshift.chooseperson", "Lựa chọn nhân viên");
                    }
                    for (String personId : personIds) {
                        Map<String, Object> params = new HashMap<>(base);
                        params.put("type", "EMPLOYEE");
                        params.put("shiftId", personId);
                        mapper.callAddSchedule(params);
                    }
                    return personIds.size();
                }
                case "DEPARTMENT": {
                    String deptNo = trimToNull(request.getDeptNo());
                    if (deptNo == null) {
                        throw new ValidationException("ar.alert.message.addempshift.choosedept", "Xin chọn phòng ban");
                    }
                    Map<String, Object> params = new HashMap<>(base);
                    params.put("type", request.isIncludeSubDept() ? "DEPARTMENTES" : "DEPARTMENT");
                    params.put("shiftId", deptNo);
                    mapper.callAddSchedule(params);

                    Map<String, Object> countParams = new HashMap<>();
                    countParams.put("deptNo", deptNo);
                    countParams.put("includeSubDept", request.isIncludeSubDept() ? "Y" : "N");
                    countParams.put("fromDate", from.format(UI_DATE));
                    return mapper.countEmpByDept(countParams);
                }
                case "GROUP": {
                    String groupNo = trimToNull(request.getDynamicGroupNo());
                    if (groupNo == null) {
                        throw new ValidationException("ar.alert.message.addempshift.choosedynamicgroup",
                                "Xin chọn NV đặc thù");
                    }
                    Map<String, Object> params = new HashMap<>(base);
                    params.put("type", "GROUP");
                    params.put("shiftId", groupNo);
                    mapper.callAddSchedule(params);

                    Map<String, Object> countParams = new HashMap<>();
                    countParams.put("dynamicGroupNo", groupNo);
                    return mapper.countEmpByDynamicGroup(countParams);
                }
                case "CLASS": {
                    String classNo = trimToNull(request.getClassShiftNo());
                    if (classNo == null) {
                        throw new ValidationException("ar.addEmpShiftView.QINGXUANZEBANZU.b", "Xin chọn ca làm");
                    }
                    Map<String, Object> params = new HashMap<>(base);
                    params.put("type", "CLASSNUM");
                    params.put("shiftId", classNo);
                    mapper.callAddSchedule(params);
                    return null;
                }
                default:
                    throw new ValidationException("common.invalidParam", "Kiểu xếp ca không hợp lệ: " + request.getType());
            }
        } catch (ValidationException e) {
            throw e;
        } catch (Exception e) {
            log.error("Lỗi xếp ca type={}, from={}, to={}", request.getType(), from, to, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public Workbook buildShiftExportWorkbook(String fromDate, String toDate) throws ValidationException {
        if (parseUiDate(fromDate) == null || parseUiDate(toDate) == null) {
            throw new ValidationException("ar.addEmpShiftView.QINGXUANZEKAISHIJIESHUSHIJIAN.b",
                    "Xin chọn thời gian bắt đầu, kết thúc!");
        }
        List<ArEmpShiftExportDto> rows;
        try {
            Map<String, Object> params = new HashMap<>();
            params.put("fromDate", fromDate);
            params.put("toDate", toDate);
            rows = mapper.selectShiftExportList(params);
        } catch (Exception e) {
            log.error("Lỗi lấy dữ liệu xuất Excel xếp ca from={}, to={}", fromDate, toDate, e);
            throw e;
        }

        Workbook wb = new XSSFWorkbook();
        Sheet sheet = wb.createSheet("addEmpShiftView_export");
        CellStyle headerStyle = createHeaderStyle(wb);
        CellStyle bodyStyle = createBodyStyle(wb);

        String[] headers = {
                msg("public.title.empId", "Mã nhân viên"),
                msg("public.title.name", "Họ tên"),
                msg("public.title.deptName", "Phòng ban"),
                msg("ar.viewCompanyCalendar.title.banci", "Ca làm"),
                msg("ar.viewardetail.title.date", "Ngày"),
                msg("ar.excelexport.title.createempid", "Mã nhân viên"),
                msg("ar.excelexport.title.createname", "Họ tên"),
                msg("ar.excelexport.title.createdate", "Thời gian tạo"),
        };
        int[] widths = {14, 24, 32, 22, 14, 16, 24, 16};
        Row header = sheet.createRow(0);
        for (int i = 0; i < headers.length; i++) {
            Cell cell = header.createCell(i);
            cell.setCellValue(headers[i]);
            cell.setCellStyle(headerStyle);
            // Không dùng autoSizeColumn (server headless) - set độ rộng cố định.
            sheet.setColumnWidth(i, widths[i] * 256);
        }
        int r = 1;
        for (ArEmpShiftExportDto d : rows) {
            Row row = sheet.createRow(r++);
            String[] values = {d.getEmpId(), d.getLocalName(), d.getDeptName(), d.getShiftName(), d.getArDateStr(),
                    d.getCreateEmpId(), d.getCreateName(), d.getCreateDate()};
            for (int i = 0; i < values.length; i++) {
                Cell cell = row.createCell(i);
                cell.setCellValue(values[i] == null ? "" : values[i]);
                cell.setCellStyle(bodyStyle);
            }
        }
        return wb;
    }

    // ======================= Lịch cá nhân =======================

    @Override
    @Transactional(readOnly = true)
    public List<ArEmpShiftOptionDto> getDateTypeList() {
        try {
            return mapper.selectDateTypeList(new HashMap<>());
        } catch (Exception e) {
            log.error("Lỗi tải danh sách loại ngày", e);
            return Collections.emptyList();
        }
    }

    @Override
    @Transactional(readOnly = true)
    public ArEmpCalendarMonthDto getEmpCalendar(int year, int month, String personId, boolean noEmp,
            String loginPersonId) {
        LocalDate now = LocalDate.now();
        int y = year > 0 ? year : now.getYear();
        int m = month > 0 ? month : now.getMonthValue();
        String targetPersonId = noEmp ? null : (trimToNull(personId) != null ? personId.trim() : loginPersonId);
        try {
            ArEmpCalendarMonthDto result = new ArEmpCalendarMonthDto();
            if (targetPersonId != null) {
                Map<String, Object> empParams = new HashMap<>();
                empParams.put("personId", targetPersonId);
                result.setEmployee(mapper.selectEmpInfo(empParams));
            }
            Map<String, Object> params = new HashMap<>();
            params.put("personId", targetPersonId);
            params.put("arMonth", String.format("%04d%02d", y, m));
            // Kỳ công theo STAT_NO của nhân viên; chế độ nhiều NV dùng STAT_NO của người đăng nhập (giống bản cũ).
            params.put("statPersonId", targetPersonId != null ? targetPersonId : loginPersonId);
            List<ArEmpCalendarDayDto> days = mapper.selectEmpCalendarList(params);
            result.setDays(days);
            return result;
        } catch (Exception e) {
            log.error("Lỗi tải lịch cá nhân personId={}, {}/{}", targetPersonId, m, y, e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void saveEmpCalendar(ArEmpCalendarSaveRequest request) {
        LocalDate today = LocalDate.now();
        try {
            for (ArEmpCalendarSaveRequest.Item item : request.getItems()) {
                String ddateStr = item.getDdateStr().replace("-", "/");
                // Ngày đã qua -> ghi AR_SHIFT_CHANGE để tính lại công (bản cũ: date.before(now)).
                boolean past = isPastDate(ddateStr, today);
                for (String personId : request.getPersonIds()) {
                    Map<String, Object> params = new HashMap<>();
                    params.put("personId", personId);
                    params.put("ddateStr", ddateStr);
                    params.put("shiftNo", trimToNull(item.getShiftNo()));
                    params.put("dateType", trimToNull(item.getDateType()));
                    if (past) {
                        mapper.insertArShiftChange(new HashMap<>(params));
                    }
                    mapper.deleteEmpSchedule(new HashMap<>(params));
                    mapper.insertEmpSchedule(params);
                }
            }
            log.info("Đã lưu lịch cá nhân: {} nhân viên x {} ngày", request.getPersonIds().size(),
                    request.getItems().size());
        } catch (Exception e) {
            log.error("Lỗi lưu lịch cá nhân personIds={}", request.getPersonIds(), e);
            throw e;
        }
    }

    // ======================= Helper =======================

    /** Bản cũ: 0h ngày đó < thời điểm hiện tại -> hôm nay và các ngày trước đều tính là đã qua. */
    private static boolean isPastDate(String ddateStr, LocalDate today) {
        try {
            return !LocalDate.parse(ddateStr, AR_DATE).isAfter(today);
        } catch (DateTimeParseException e) {
            return false;
        }
    }

    private static LocalDate parseUiDate(String s) {
        if (s == null || s.trim().isEmpty()) {
            return null;
        }
        try {
            return LocalDate.parse(s.trim(), UI_DATE);
        } catch (DateTimeParseException e) {
            return null;
        }
    }

    private static String trimToNull(String s) {
        return s == null || s.trim().isEmpty() ? null : s.trim();
    }

    private static String msg(String key, String fallback) {
        try {
            String v = I18nUtil.getMessage(key);
            return v == null || v.isEmpty() || v.equals(key) ? fallback : v;
        } catch (Exception e) {
            return fallback;
        }
    }

    private static CellStyle createHeaderStyle(Workbook wb) {
        CellStyle style = wb.createCellStyle();
        Font font = wb.createFont();
        font.setBold(true);
        style.setFont(font);
        style.setFillForegroundColor(IndexedColors.GREY_25_PERCENT.getIndex());
        style.setFillPattern(FillPatternType.SOLID_FOREGROUND);
        setBorder(style);
        return style;
    }

    private static CellStyle createBodyStyle(Workbook wb) {
        CellStyle style = wb.createCellStyle();
        setBorder(style);
        return style;
    }

    private static void setBorder(CellStyle style) {
        style.setBorderTop(BorderStyle.THIN);
        style.setBorderBottom(BorderStyle.THIN);
        style.setBorderLeft(BorderStyle.THIN);
        style.setBorderRight(BorderStyle.THIN);
    }
}
