package com.ait.ar.report.service.impl;

import com.ait.ar.report.dto.ArDeptShiftRowDto;
import com.ait.ar.report.mapper.ArReportMapper;
import com.ait.ar.report.service.ArReportService;
import com.ait.edu.trainEducation.mapper.EduTrainReportMapper;
import com.ait.edu.trainEducation.model.EduTrainReportMenu;
import com.ait.exception.ValidationException;
import com.ait.util.I18nUtil;
import org.apache.poi.ss.usermodel.BorderStyle;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.FillPatternType;
import org.apache.poi.ss.usermodel.Font;
import org.apache.poi.ss.usermodel.HorizontalAlignment;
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
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Dùng lại EduTrainReportMapper#findMenu (cùng câu SQL SY_CODE + REPORT_CENTER của
 * getCodeListByParentCode + getreportList bản gốc, chỉ khác mã cha) thay vì viết mapper mới.
 */
@Service
public class ArReportServiceImpl implements ArReportService {

    private static final Logger log = LoggerFactory.getLogger(ArReportServiceImpl.class);

    /** menuNo -> mã cha loại báo cáo (SY_CODE), giữ đúng bảng ánh xạ của ArReportCtroller bản gốc. */
    private static final Map<String, String> MENU_PARENT_CODES = new HashMap<>();

    static {
        MENU_PARENT_CODES.put("14013782", "22116");    // Báo cáo lương
        MENU_PARENT_CODES.put("14013665", "14015311"); // Báo cáo nhân sự
        MENU_PARENT_CODES.put("14013758", "22114");    // Báo cáo chấm công
        MENU_PARENT_CODES.put("14014477", "14015405"); // Báo cáo đào tạo
    }

    @Autowired
    private EduTrainReportMapper eduTrainReportMapper;

    @Autowired
    private ArReportMapper arReportMapper;

    @Override
    @Transactional(readOnly = true)
    public List<EduTrainReportMenu> findMenu(String menuNo) {
        String parentCode = menuNo == null ? null : MENU_PARENT_CODES.get(menuNo.trim());
        log.info("Lấy cây loại báo cáo, menuNo={}, parentCode={}", menuNo, parentCode);
        if (parentCode == null) {
            return Collections.emptyList();
        }
        try {
            return eduTrainReportMapper.findMenu(parentCode);
        } catch (Exception e) {
            log.error("Lỗi khi lấy cây loại báo cáo menuNo={}", menuNo, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public Workbook buildDeptShiftWorkbook(String arMonth, String deptNos) throws ValidationException {
        log.info("Xuất bảng chấm công (Excel) theo phòng ban, arMonth={}, deptNos={}", arMonth, deptNos);
        YearMonth ym;
        try {
            ym = YearMonth.parse(arMonth == null ? "" : arMonth.trim(), DateTimeFormatter.ofPattern("yyyyMM"));
        } catch (DateTimeParseException e) {
            throw new ValidationException("ess.viewMonthDetailList.msg.selectMonth", "Vui lòng chọn tháng");
        }
        if (deptNos == null || deptNos.trim().isEmpty()) {
            throw new ValidationException("alert.trans.message.selectDept", "Xin chọn phòng ban");
        }

        List<ArDeptShiftRowDto> shifts;
        List<ArDeptShiftRowDto> calendar;
        try {
            Map<String, Object> params = new HashMap<>();
            params.put("arMonth", arMonth.trim());
            params.put("deptNos", deptNos.trim());
            shifts = arReportMapper.selectDeptShiftList(params);
            Map<String, Object> calParams = new HashMap<>();
            calParams.put("arMonth", arMonth.trim());
            calendar = arReportMapper.selectCompanyCalendarShiftList(calParams);
        } catch (Exception e) {
            log.error("Lỗi lấy dữ liệu bảng chấm công (Excel) arMonth={}, deptNos={}", arMonth, deptNos, e);
            throw e;
        }

        // Ca theo lịch công ty theo ngày (bản gốc lấy theo vị trí j trong list - ở đây ghép theo ngày cho chắc)
        Map<String, String> calendarShift = new HashMap<>();
        for (ArDeptShiftRowDto c : calendar) {
            if (c.getArDateStr() != null) {
                calendarShift.put(c.getArDateStr(), c.getShiftName());
            }
        }

        // Gom ca theo nhân viên (SQL đã sắp theo EMPID, ngày) - giữ thứ tự nhân viên
        Map<String, ArDeptShiftRowDto> emps = new LinkedHashMap<>();
        Map<String, Map<String, String>> empShifts = new HashMap<>();
        for (ArDeptShiftRowDto r : shifts) {
            if (r.getEmpId() == null) continue;
            emps.putIfAbsent(r.getEmpId(), r);
            if (r.getArDateStr() != null && r.getShiftName() != null) {
                empShifts.computeIfAbsent(r.getEmpId(), k -> new HashMap<>()).put(r.getArDateStr(), r.getShiftName());
            }
        }

        // Các ngày trong tháng (1 -> ngày cuối tháng) giống aliasNameList bản gốc
        List<LocalDate> days = new ArrayList<>();
        for (int d = 1; d <= ym.lengthOfMonth(); d++) {
            days.add(ym.atDay(d));
        }
        DateTimeFormatter keyFmt = DateTimeFormatter.ISO_LOCAL_DATE;
        DateTimeFormatter headFmt = DateTimeFormatter.ofPattern("dd/MM/yyyy");

        Workbook wb = new XSSFWorkbook();
        Sheet sheet = wb.createSheet("DeptShift_" + arMonth.trim());
        CellStyle headerStyle = createHeaderStyle(wb);
        CellStyle bodyStyle = createBodyStyle(wb);

        Row header = sheet.createRow(0);
        String[] fixed = {
                msg("common.empId", "Mã nhân viên"),
                msg("common.empName", "Họ tên"),
                msg("common.deptName", "Phòng ban"),
        };
        int[] fixedWidths = {14, 24, 32};
        int col = 0;
        for (int i = 0; i < fixed.length; i++, col++) {
            setCell(header, col, fixed[i], headerStyle);
            // Không dùng autoSizeColumn (server headless) - set độ rộng cố định.
            sheet.setColumnWidth(col, fixedWidths[i] * 256);
        }
        for (LocalDate day : days) {
            setCell(header, col, day.format(headFmt), headerStyle);
            sheet.setColumnWidth(col, 12 * 256);
            col++;
        }
        sheet.createFreezePane(3, 1);

        int r = 1;
        for (ArDeptShiftRowDto emp : emps.values()) {
            Row row = sheet.createRow(r++);
            setCell(row, 0, emp.getEmpId(), bodyStyle);
            setCell(row, 1, emp.getLocalName(), bodyStyle);
            setCell(row, 2, emp.getDeptName(), bodyStyle);
            Map<String, String> own = empShifts.getOrDefault(emp.getEmpId(), Collections.emptyMap());
            int c = 3;
            for (LocalDate day : days) {
                String key = day.format(keyFmt);
                String name = own.containsKey(key) ? own.get(key) : calendarShift.get(key);
                setCell(row, c++, name, bodyStyle);
            }
        }
        return wb;
    }

    private static void setCell(Row row, int col, String value, CellStyle style) {
        Cell cell = row.createCell(col);
        cell.setCellValue(value == null ? "" : value);
        cell.setCellStyle(style);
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
        style.setAlignment(HorizontalAlignment.CENTER);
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
