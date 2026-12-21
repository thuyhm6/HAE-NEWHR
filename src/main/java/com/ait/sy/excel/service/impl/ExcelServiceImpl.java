package com.ait.sy.excel.service.impl;

import com.ait.util.excel.ExcelUploadUtil;
import com.ait.sy.excel.mapper.ExcelMapper;
import com.ait.sy.excel.service.ExcelService;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellType;
import org.apache.poi.ss.usermodel.DataFormatter;
import org.apache.poi.ss.usermodel.DateUtil;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFSheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class ExcelServiceImpl implements ExcelService {

    private static final Logger log = LoggerFactory.getLogger(ExcelServiceImpl.class);

    @Autowired
    private ExcelMapper mapper;

    @Override
    public Workbook buildTemplate(List<Map<String, Object>> shiftList, List<Map<String, Object>> typeList,
            String templateName) {
        try {
            ClassPathResource resource = new ClassPathResource("templates/" + templateName + ".xlsx");
            XSSFWorkbook wb = new XSSFWorkbook(resource.getInputStream());
            List<Map<String, Object>> safeTypeList = typeList == null ? new ArrayList<>() : typeList;
            List<Map<String, Object>> safeShiftList = shiftList == null ? new ArrayList<>() : shiftList;

            XSSFSheet codeSheet = wb.getSheet("TemplateCode");
            if (codeSheet != null) {
                for (int i = codeSheet.getLastRowNum(); i >= 1; i--) {
                    Row row = codeSheet.getRow(i);
                    if (row != null) {
                        codeSheet.removeRow(row);
                    }
                }

                int maxRows = Math.max(safeTypeList.size(), safeShiftList.size());
                for (int i = 0; i < maxRows; i++) {
                    Row row = codeSheet.createRow(i + 1);
                    if (i < safeTypeList.size()) {
                        row.createCell(0).setCellValue(str(safeTypeList.get(i).get("name")));
                        row.createCell(1).setCellValue(str(safeTypeList.get(i).get("code")));
                    }
                    if (i < safeShiftList.size()) {
                        row.createCell(2).setCellValue(str(safeShiftList.get(i).get("nameVi")));
                        row.createCell(3).setCellValue(str(safeShiftList.get(i).get("shiftNo")));
                    }
                }
            }

            return wb;
        } catch (IOException e) {
            log.error("Failed to load template from classpath templateName={}", templateName, e);
            throw new RuntimeException("Khong the doc file mau " + templateName + ".xlsx.", e);
        }
    }

    @Override
    @Transactional
    public List<String> importTemplate(String templateName, MultipartFile file) throws IOException {
        String normalizedTemplateName = normalizeTemplateName(templateName);
        if (normalizedTemplateName == null) {
            throw new IllegalArgumentException("templateName is required.");
        }

        if ("AR_SCHEDULE_HAE_Template".equalsIgnoreCase(normalizedTemplateName)) {
            return importScheduleHaeTemplate(file);
        } else if ("AttendanceApply_add_Template".equalsIgnoreCase(normalizedTemplateName)) {
            return importAttendanceApplyTemplate(file);
        } else if ("OvertimeApply_add_Template".equalsIgnoreCase(normalizedTemplateName)) {
            return importOvertimeApplyTemplate(file);
        }

        throw new IllegalArgumentException("Template import not supported: " + normalizedTemplateName);
    }

    private List<String> importScheduleHaeTemplate(MultipartFile file) throws IOException {
        List<String> errors = new ArrayList<>();

        try (Workbook wb = ExcelUploadUtil.open(file)) {
            Sheet sheet = wb.getSheet("Template");
            if (sheet == null) {
                sheet = wb.getSheetAt(0);
            }

            for (int i = 1; i <= sheet.getLastRowNum(); i++) {
                Row row = sheet.getRow(i);
                if (row == null) {
                    continue;
                }

                String empId = getCellStr(row.getCell(0));
                String date = getCellStr(row.getCell(2));
                String typeCodeRaw = getCellStr(row.getCell(4));
                String shiftCode = getCellStr(row.getCell(6));
                String remark = getCellStr(row.getCell(7));

                if (empId.trim().isEmpty() && date.trim().isEmpty()) {
                    continue;
                }

                if (empId.trim().isEmpty()) {
                    errors.add("Dong " + (i + 1) + ": Thieu Employee ID");
                    continue;
                }
                if (date.trim().isEmpty()) {
                    errors.add("Dong " + (i + 1) + ": Thieu Date");
                    continue;
                }
                if (shiftCode.trim().isEmpty()) {
                    errors.add("Dong " + (i + 1) + ": Thieu Shift Code (cot G)");
                    continue;
                }

                String personId = mapper.getPersonIdByEmpId(empId);
                if (personId == null) {
                    errors.add("Dong " + (i + 1) + ": Khong tim thay nhan vien voi EmpId=" + empId);
                    continue;
                }

                String arDateStr = formatDateStr(date);
                if (arDateStr == null) {
                    errors.add("Dong " + (i + 1) + ": Ngay khong dung dinh dang dd/MM/yyyy: " + date);
                    continue;
                }

                Long typeid = null;
                if (!typeCodeRaw.trim().isEmpty()) {
                    try {
                        typeid = Long.parseLong(typeCodeRaw.replaceAll("\\.0$", ""));
                    } catch (NumberFormatException ignored) {
                        // ignore
                    }
                }

                Map<String, Object> rowData = new HashMap<>();
                rowData.put("personId", personId);
                rowData.put("shiftNo", shiftCode);
                rowData.put("arDateStr", arDateStr);
                rowData.put("typeid", typeid);
                rowData.put("remark", remark.trim().isEmpty() ? null : remark);

                mapper.insertScheduleHae(rowData);
            }
        }
        return errors;
    }

    private List<String> importAttendanceApplyTemplate(MultipartFile file) throws IOException {
        List<String> errors = new ArrayList<>();
        Map<String, Object> clearParams = new HashMap<>();
        mapper.deleteAttendanceApplyTempByUploader(clearParams);

        try (Workbook wb = ExcelUploadUtil.open(file)) {
            Sheet sheet = wb.getSheet("Template");
            if (sheet == null) {
                sheet = wb.getSheetAt(0);
            }
            DataFormatter formatter = new DataFormatter();

            for (int i = 1; i <= sheet.getLastRowNum(); i++) {
                Row row = sheet.getRow(i);
                if (row == null) {
                    continue;
                }

                String empId = getCellText(row.getCell(0), formatter);
                String applyName = getCellText(row.getCell(1), formatter);
                String attendanceDate = normalizeDateCell(row.getCell(2), formatter);
                String affirmFlag = "14014308";
                String leaveTypeCode = getCellStr(row.getCell(4));
                String leaveFromDate = normalizeDateCell(row.getCell(5), formatter);
                String leaveFromTime = normalizeTimeCell(row.getCell(6), formatter);
                String leaveToDate = normalizeDateCell(row.getCell(7), formatter);
                String leaveToTime = normalizeTimeCell(row.getCell(8), formatter);
                String leaveReason = getCellText(row.getCell(9), formatter);

                if (leaveFromDate.trim().isEmpty()) {
                    leaveFromDate = attendanceDate;
                }
                if (leaveToDate.trim().isEmpty()) {
                    leaveToDate = attendanceDate;
                }

                if (isAllBlank(empId, applyName, attendanceDate, affirmFlag, leaveTypeCode, leaveFromDate,
                        leaveFromTime, leaveToDate, leaveToTime, leaveReason)) {
                    continue;
                }
                if (empId.trim().isEmpty()) {
                    errors.add("Dong " + (i + 1) + ": Thieu Employee ID");
                    continue;
                }

                Map<String, Object> rowData = new HashMap<>();
                rowData.put("empId", empId.trim().isEmpty() ? null : empId);
                rowData.put("applyName", applyName.trim().isEmpty() ? null : applyName);
                rowData.put("leaveTypeCode", leaveTypeCode.trim().isEmpty() ? null : leaveTypeCode);
                rowData.put("leaveFromDate", leaveFromDate.trim().isEmpty() ? null : leaveFromDate);
                rowData.put("leaveFromTime", leaveFromTime.trim().isEmpty() ? null : leaveFromTime);
                rowData.put("leaveToDate", leaveToDate.trim().isEmpty() ? null : leaveToDate);
                rowData.put("leaveToTime", leaveToTime.trim().isEmpty() ? null : leaveToTime);
                rowData.put("applyLength", null);
                rowData.put("leaveReason", leaveReason.trim().isEmpty() ? null : leaveReason);
                rowData.put("affirmFlag", affirmFlag.trim().isEmpty() ? null : affirmFlag);
                rowData.put("lineId", String.valueOf(i));
                rowData.put("uploadErrorMsg", null);
                rowData.put("resultFlag", "N");

                try {
                    mapper.insertAttendanceApplyTemp(rowData);
                } catch (Exception ex) {
                    log.error("Failed to import attendance apply row={} empId={}", i + 1, empId, ex);
                    errors.add("Dong " + (i + 1) + ": Loi insert du lieu.");
                }
            }
        }

        Map<String, Object> validateParams = new HashMap<>();
        validateParams.put("message", "");
        mapper.callValidateAttendanceApplyTemp(validateParams);

        String validateMessage = toTrimmedString(validateParams.get("message"));
        if (isValidationErrorMessage(validateMessage)) {
            errors.add(validateMessage);
        }

        return errors;
    }

    private List<String> importOvertimeApplyTemplate(MultipartFile file) throws IOException {
        List<String> errors = new ArrayList<>();
        Map<String, Object> clearParams = new HashMap<>();
        mapper.deleteOvertimeApplyTempByUploader(clearParams);

        try (Workbook wb = ExcelUploadUtil.open(file)) {
            Sheet sheet = wb.getSheet("Template");
            if (sheet == null) {
                sheet = wb.getSheetAt(0);
            }
            DataFormatter formatter = new DataFormatter();
            // Mẫu hiện tại (19 cột) có thêm Tên xe/Điểm đưa đón ở J..M nên "Remark" nằm ở cột N;
            // mẫu cũ (10 cột) để "Remark" ở cột J -> xác định theo tiêu đề thay vì cố định.
            Row headerRow = sheet.getRow(0);
            int remarkCol = findHeaderColumn(headerRow, formatter, 9, "remar", "ghi chú", "reson", "lý do");
            // Port importApplyOt (ExcelImportCtroller dự án cũ): CAR_ADDRESS, CAR_ADDRESS_DETAIL, AFFIRMOR_ID_1..4.
            // Không có cột tương ứng (mẫu 10 cột cũ) -> -1, bỏ qua.
            int carCodeCol = findHeaderColumn(headerRow, formatter, -1, "mã xe");
            int carDetailCodeCol = findHeaderColumn(headerRow, formatter, -1, "mã điểm");
            int[] affirmorCols = new int[4];
            for (int k = 0; k < affirmorCols.length; k++) {
                affirmorCols[k] = findHeaderColumn(headerRow, formatter, -1, "affirmor_id_" + (k + 1));
            }

            for (int i = 1; i <= sheet.getLastRowNum(); i++) {
                Row row = sheet.getRow(i);
                if (row == null) {
                    continue;
                }

                String empId = getCellText(row.getCell(0), formatter);
                String applyName = getCellText(row.getCell(1), formatter);
                String applyOtDate = normalizeDateCell(row.getCell(2), formatter);
                String otFromDate = normalizeDateCell(row.getCell(3), formatter);
                String otFromTime = normalizeTimeCell(row.getCell(4), formatter);
                String otToDate = normalizeDateCell(row.getCell(5), formatter);
                String otToTime = normalizeTimeCell(row.getCell(6), formatter);
                String deductYn = normalizeFlagCell(row.getCell(7), formatter);
                String acrossDayYn = normalizeFlagCell(row.getCell(8), formatter);
                String applyOtRemark = getCellText(row.getCell(remarkCol), formatter);
                // Cột mã là công thức VLOOKUP -> getCellStr đọc giá trị đã tính
                String carAddress = carCodeCol < 0 ? "" : getCellStr(row.getCell(carCodeCol)).trim();
                String carAddressDetail = carDetailCodeCol < 0 ? "" : getCellStr(row.getCell(carDetailCodeCol)).trim();
                String[] affirmors = new String[affirmorCols.length];
                for (int k = 0; k < affirmorCols.length; k++) {
                    affirmors[k] = affirmorCols[k] < 0 ? "" : getCellText(row.getCell(affirmorCols[k]), formatter);
                }

                if (otFromDate.trim().isEmpty()) {
                    otFromDate = applyOtDate;
                }
                if (otToDate.trim().isEmpty()) {
                    otToDate = applyOtDate;
                }

                if (isAllBlank(empId, applyName, applyOtDate, otFromDate, otFromTime, otToDate, otToTime, deductYn,
                        acrossDayYn, applyOtRemark)) {
                    continue;
                }
                if (empId.trim().isEmpty()) {
                    errors.add("Dong " + (i + 1) + ": Thieu Employee ID");
                    continue;
                }

                Map<String, Object> rowData = new HashMap<>();
                rowData.put("empId", empId.trim().isEmpty() ? null : empId);
                rowData.put("applyName", applyName.trim().isEmpty() ? null : applyName);
                rowData.put("applyOtDate", applyOtDate.trim().isEmpty() ? null : applyOtDate);
                rowData.put("otFromDate", otFromDate.trim().isEmpty() ? null : otFromDate);
                rowData.put("otFromTime", otFromTime.trim().isEmpty() ? null : otFromTime);
                rowData.put("otToDate", otToDate.trim().isEmpty() ? null : otToDate);
                rowData.put("otToTime", otToTime.trim().isEmpty() ? null : otToTime);
                rowData.put("otApplyHour", null);
                rowData.put("applyOtRemark", applyOtRemark.trim().isEmpty() ? null : applyOtRemark);
                rowData.put("affirmFlag", "14014306");
                rowData.put("lineId", String.valueOf(i));
                rowData.put("uploadErrorMsg", null);
                rowData.put("resultFlag", "N");
                rowData.put("otTypeCode", null);
                rowData.put("adjustYn", "0");
                rowData.put("specialYn", acrossDayYn.trim().isEmpty() ? "0" : acrossDayYn);
                rowData.put("offsetYn", "0");
                rowData.put("deductYn", deductYn.trim().isEmpty() ? "0" : deductYn);
                // Mẫu mới không còn cột "Đăng ký xe (0,1)" như bản cũ -> có chọn xe thì coi là đăng ký xe.
                rowData.put("usecarYn", carAddress.isEmpty() ? "0" : "1");
                rowData.put("carAddress", carAddress.isEmpty() ? null : carAddress);
                rowData.put("carAddressDetail", carAddressDetail.isEmpty() ? null : carAddressDetail);
                for (int k = 0; k < affirmors.length; k++) {
                    rowData.put("affirmorId" + (k + 1), affirmors[k].trim().isEmpty() ? null : affirmors[k].trim());
                }

                try {
                    mapper.insertOvertimeApplyTemp(rowData);
                } catch (Exception ex) {
                    log.error("Failed to import overtime apply row={} empId={}", i + 1, empId, ex);
                    errors.add("Dong " + (i + 1) + ": Loi insert du lieu.");
                }
            }
        }

        Map<String, Object> validateParams = new HashMap<>();
        validateParams.put("message", "");
        mapper.callValidateOvertimeApplyTemp(validateParams);

        String validateMessage = toTrimmedString(validateParams.get("message"));
        if (isValidationErrorMessage(validateMessage)) {
            errors.add(validateMessage);
        }

        return errors;
    }

    private String str(Object o) {
        return o == null ? "" : o.toString();
    }

    private String getCellStr(Cell cell) {
        if (cell == null) {
            return "";
        }
        switch (cell.getCellType()) {
            case STRING:
                return cell.getStringCellValue().trim();
            case NUMERIC:
                if (DateUtil.isCellDateFormatted(cell)) {
                    return new SimpleDateFormat("dd/MM/yyyy").format(cell.getDateCellValue());
                }
                double d = cell.getNumericCellValue();
                return (d == Math.floor(d)) ? String.valueOf((long) d) : String.valueOf(d);
            case FORMULA:
                try {
                    return String.valueOf((long) cell.getNumericCellValue());
                } catch (Exception e) {
                    return cell.getStringCellValue();
                }
            case BOOLEAN:
                return String.valueOf(cell.getBooleanCellValue());
            default:
                return "";
        }
    }

    private String formatDateStr(String raw) {
        try {
            if (raw.matches("\\d{2}/\\d{2}/\\d{4}")) {
                String[] p = raw.split("/");
                return p[2] + "/" + p[1] + "/" + p[0];
            } else if (raw.matches("\\d{4}[/-]\\d{2}[/-]\\d{2}")) {
                return raw.replace("-", "/");
            }
        } catch (Exception ignored) {
            // ignore
        }
        return null;
    }

    private String normalizeTemplateName(String templateName) {
        if (templateName == null) {
            return null;
        }
        String value = templateName.trim();
        if (value.isEmpty()) {
            return null;
        }
        if (value.toLowerCase(Locale.ROOT).endsWith(".xlsx")) {
            value = value.substring(0, value.length() - 5);
        }
        return value;
    }

    private String getCellText(Cell cell, DataFormatter formatter) {
        if (cell == null) {
            return "";
        }
        String value = formatter.formatCellValue(cell);
        return value == null ? "" : value.trim();
    }

    private String normalizeDateCell(Cell cell, DataFormatter formatter) {
        if (cell == null) {
            return "";
        }
        if (cell.getCellType() == CellType.NUMERIC && DateUtil.isCellDateFormatted(cell)) {
            return new SimpleDateFormat("yyyy-MM-dd").format(cell.getDateCellValue());
        }
        String value = getCellText(cell, formatter);
        if (value.isEmpty()) {
            return "";
        }

        if (value.matches("\\d{4}[/-]\\d{1,2}[/-]\\d{1,2}")) {
            String[] parts = value.replace("/", "-").split("-");
            return parts[0] + "-" + pad2(parts[1]) + "-" + pad2(parts[2]);
        }

        if (value.matches("\\d{1,2}[/-]\\d{1,2}[/-]\\d{4}")) {
            String[] parts = value.replace("/", "-").split("-");
            return parts[2] + "-" + pad2(parts[1]) + "-" + pad2(parts[0]);
        }
        return value;
    }

    private String normalizeTimeCell(Cell cell, DataFormatter formatter) {
        if (cell == null) {
            return "";
        }
        if (cell.getCellType() == CellType.NUMERIC) {
            if (DateUtil.isCellDateFormatted(cell)) {
                return new SimpleDateFormat("HH:mm").format(cell.getDateCellValue());
            }
            double numeric = cell.getNumericCellValue();
            if (numeric >= 0 && numeric < 1) {
                int totalMinutes = (int) Math.round(numeric * 24 * 60);
                int hour = (totalMinutes / 60) % 24;
                int minute = totalMinutes % 60;
                return String.format("%02d:%02d", hour, minute);
            }
        }

        String value = getCellText(cell, formatter);
        if (value.isEmpty()) {
            return "";
        }

        if (value.matches("\\d{1,2}:\\d{1,2}(:\\d{1,2})?")) {
            String[] parts = value.split(":");
            return pad2(parts[0]) + ":" + pad2(parts[1]);
        }

        if (value.matches("\\d{3,4}")) {
            String digits = value.length() == 3 ? "0" + value : value;
            return digits.substring(0, 2) + ":" + digits.substring(2, 4);
        }
        return value;
    }

    private String normalizeFlagCell(Cell cell, DataFormatter formatter) {
        String value = getCellText(cell, formatter);
        if (value.isEmpty()) {
            return "";
        }
        if ("1".equals(value) || "0".equals(value)) {
            return value;
        }
        if ("1.0".equals(value)) {
            return "1";
        }
        if ("0.0".equals(value)) {
            return "0";
        }
        return value;
    }

    private String pad2(String raw) {
        String value = raw == null ? "" : raw.trim();
        if (value.length() >= 2) {
            return value;
        }
        return "0" + value;
    }

    /** Tìm cột có tiêu đề bắt đầu bằng một trong các từ khóa (không phân biệt hoa thường); không thấy thì trả defaultCol. */
    private int findHeaderColumn(Row header, DataFormatter formatter, int defaultCol, String... prefixes) {
        if (header == null) {
            return defaultCol;
        }
        for (int c = 0; c < header.getLastCellNum(); c++) {
            String text = getCellText(header.getCell(c), formatter).trim().toLowerCase(Locale.ROOT);
            for (String prefix : prefixes) {
                if (text.startsWith(prefix)) {
                    return c;
                }
            }
        }
        return defaultCol;
    }

    private boolean isAllBlank(String... values) {
        for (String value : values) {
            if (value != null && !value.trim().isEmpty()) {
                return false;
            }
        }
        return true;
    }

    private String toTrimmedString(Object value) {
        return value == null ? "" : value.toString().trim();
    }

    private boolean isValidationErrorMessage(String message) {
        if (message == null || message.trim().isEmpty()) {
            return false;
        }
        String normalized = message.toLowerCase(Locale.ROOT);
        return normalized.contains("error")
                || normalized.contains("loi")
                || normalized.contains("ora-");
    }

    @Override
    public List<Map<String, Object>> getDeptList() {
        try {
            List<Map<String, Object>> list = mapper.getDeptList(new HashMap<>());
            return list == null ? new ArrayList<>() : list;
        } catch (Exception e) {
            log.error("Failed to load department list for template", e);
            return new ArrayList<>();
        }
    }

    @Override
    public List<Map<String, Object>> getCostCenterList() {
        try {
            List<Map<String, Object>> list = mapper.getCostCenterList(new HashMap<>());
            return list == null ? new ArrayList<>() : list;
        } catch (Exception e) {
            log.error("Failed to load cost center list for template", e);
            return new ArrayList<>();
        }
    }

    @Override
    public Workbook buildStartPointTemplate(List<List<String[]>> groups, String templateName) {
        // Sinh bằng code (file StartPoint_add_Template.xlsx không tồn tại trong classpath) –
        // khớp 20 cột A..T mà HrRecruitManageServiceImpl#importBatchExcel đọc.
        log.info("Build start-point template templateName={} groups={}", templateName, groups == null ? 0 : groups.size());
        return buildCodeLookupTemplate(START_POINT_HEADERS, START_POINT_NAME_COLS, groups,
                new int[] { 0, 1, 2 }, new int[] { 0 }, templateName);
    }

    @Override
    public Workbook buildNewEmpTemplate(List<List<String[]>> groups, String templateName) {
        // Sinh bằng code – khớp 45 cột A..AS mà HrRecruitManageServiceImpl#importRblBatchExcel đọc.
        // File cũ MassNewAction_Hire.xls (dự án cũ) có ~75 cột, không dùng lại được.
        log.info("Build new-emp template templateName={} groups={}", templateName, groups == null ? 0 : groups.size());
        return buildCodeLookupTemplate(NEW_EMP_HEADERS, NEW_EMP_NAME_COLS, groups,
                new int[] { 0, 1, 4 }, new int[] { 0, 29, 41, 42, 58, 63 }, templateName);
    }

    /**
     * Dựng file mẫu import gồm sheet "Template" (dòng 1 = tiêu đề, dữ liệu từ dòng 2) và
     * sheet "TemplateCode" (danh mục). Mỗi cột tên trong nameCols có dropdown, cột kế bên
     * (nameCol + 1) là mã, tự điền bằng VLOOKUP theo tên đã chọn.
     *
     * @param groups       groups[g] = danh sách {tên, mã} cho cặp cột (nameCols[g], nameCols[g] + 1)
     * @param requiredCols cột bắt buộc (tiêu đề chữ đỏ)
     * @param textCols     cột định dạng text (giữ số 0 đầu)
     */
    private Workbook buildCodeLookupTemplate(String[] headers, int[] nameCols, List<List<String[]>> groups,
            int[] requiredCols, int[] textCols, String templateName) {
        XSSFWorkbook wb = new XSSFWorkbook();
        try {
            XSSFSheet sheet = wb.createSheet("Template");
            XSSFSheet codeSheet = wb.createSheet("TemplateCode");
            List<List<String[]>> safeGroups = groups == null ? new ArrayList<>() : groups;

            // Style
            org.apache.poi.ss.usermodel.Font boldFont = wb.createFont();
            boldFont.setBold(true);
            org.apache.poi.ss.usermodel.Font reqFont = wb.createFont();
            reqFont.setBold(true);
            reqFont.setColor(org.apache.poi.ss.usermodel.IndexedColors.RED.getIndex());
            org.apache.poi.ss.usermodel.Font codeFont = wb.createFont();
            codeFont.setBold(true);
            codeFont.setColor(org.apache.poi.ss.usermodel.IndexedColors.BLUE.getIndex());
            org.apache.poi.ss.usermodel.CellStyle headerStyle = createHeaderStyle(wb, boldFont);
            org.apache.poi.ss.usermodel.CellStyle reqStyle = createHeaderStyle(wb, reqFont);
            org.apache.poi.ss.usermodel.CellStyle codeStyle = createHeaderStyle(wb, codeFont);
            org.apache.poi.ss.usermodel.CellStyle textStyle = wb.createCellStyle();
            textStyle.setDataFormat(wb.createDataFormat().getFormat("@"));

            // Header sheet Template
            Row header = sheet.createRow(0);
            header.setHeightInPoints(32);
            java.util.Set<Integer> codeCols = new java.util.HashSet<>();
            for (int nameCol : nameCols) {
                codeCols.add(nameCol + 1);
            }
            java.util.Set<Integer> reqCols = new java.util.HashSet<>();
            for (int c : requiredCols) {
                reqCols.add(c);
            }
            for (int c = 0; c < headers.length; c++) {
                Cell cell = header.createCell(c);
                cell.setCellValue(headers[c]);
                if (reqCols.contains(c)) {
                    cell.setCellStyle(reqStyle);      // Bắt buộc
                } else if (codeCols.contains(c)) {
                    cell.setCellStyle(codeStyle);     // Cột mã: tự điền theo tên đã chọn
                } else {
                    cell.setCellStyle(headerStyle);
                }
                sheet.setColumnWidth(c, codeCols.contains(c) ? 3600 : 5600);
            }
            for (int c : textCols) {
                sheet.setDefaultColumnStyle(c, textStyle);
            }
            sheet.createFreezePane(2, 1);

            // Sheet TemplateCode: mỗi nhóm 2 cột (tên, mã), dòng 1 là tiêu đề
            for (int g = 0; g < safeGroups.size() && g < nameCols.length; g++) {
                int nameCol = nameCols[g];
                addCodeLookup(wb, sheet, codeSheet, g, nameCol, headers[nameCol], headers[nameCol + 1],
                        safeGroups.get(g), headerStyle, 1, IMPORT_TEMPLATE_ROWS);
            }
            wb.setForceFormulaRecalculation(true);
            return wb;
        } catch (RuntimeException e) {
            log.error("Failed to build import template templateName={}", templateName, e);
            try {
                wb.close();
            } catch (IOException ignored) {
                // bỏ qua
            }
            throw e;
        }
    }

    /**
     * Ghi danh mục {tên, mã} vào cặp cột (listIndex*2, +1) của sheet TemplateCode, gắn dropdown cho
     * cột tên nameCol trên sheet dữ liệu và công thức VLOOKUP cho cột mã (nameCol + 1),
     * từ dòng firstDataRow tới lastDataRow (chỉ số 0-based).
     */
    private void addCodeLookup(XSSFWorkbook wb, Sheet sheet, Sheet codeSheet, int listIndex, int nameCol,
            String nameHeader, String codeHeader, List<String[]> group,
            org.apache.poi.ss.usermodel.CellStyle headerStyle, int firstDataRow, int lastDataRow) {
        List<String[]> safeGroup = group == null ? new ArrayList<>() : group;
        int listCol = listIndex * 2;
        Row codeHeaderRow = codeSheet.getRow(0) == null ? codeSheet.createRow(0) : codeSheet.getRow(0);
        Cell h1 = codeHeaderRow.createCell(listCol);
        h1.setCellValue(nameHeader);
        Cell h2 = codeHeaderRow.createCell(listCol + 1);
        h2.setCellValue(codeHeader);
        if (headerStyle != null) {
            h1.setCellStyle(headerStyle);
            h2.setCellStyle(headerStyle);
        }
        codeSheet.setColumnWidth(listCol, 9000);
        codeSheet.setColumnWidth(listCol + 1, 3600);
        for (int i = 0; i < safeGroup.size(); i++) {
            Row r = codeSheet.getRow(i + 1) == null ? codeSheet.createRow(i + 1) : codeSheet.getRow(i + 1);
            r.createCell(listCol).setCellValue(safeGroup.get(i)[0]);
            r.createCell(listCol + 1).setCellValue(safeGroup.get(i)[1]);
        }
        if (safeGroup.isEmpty()) {
            return; // Không có danh mục: để người dùng tự nhập mã
        }

        String sheetRef = "'" + codeSheet.getSheetName() + "'!";
        String nameLetter = org.apache.poi.ss.util.CellReference.convertNumToColString(listCol);
        String codeLetter = org.apache.poi.ss.util.CellReference.convertNumToColString(listCol + 1);
        String listRef = sheetRef + "$" + nameLetter + "$2:$" + nameLetter + "$" + (safeGroup.size() + 1);
        String lookupRef = sheetRef + "$" + nameLetter + "$2:$" + codeLetter + "$" + (safeGroup.size() + 1);
        String rangeName = "TPL_LIST_" + listIndex;
        org.apache.poi.ss.usermodel.Name name = wb.getName(rangeName);
        if (name == null) {
            name = wb.createName();
            name.setNameName(rangeName);
        }
        name.setRefersToFormula(listRef);

        // Dropdown chọn tên
        org.apache.poi.ss.usermodel.DataValidationHelper dvHelper = sheet.getDataValidationHelper();
        org.apache.poi.ss.util.CellRangeAddressList region =
                new org.apache.poi.ss.util.CellRangeAddressList(firstDataRow, lastDataRow, nameCol, nameCol);
        org.apache.poi.ss.usermodel.DataValidation dv = dvHelper.createValidation(
                dvHelper.createFormulaListConstraint(rangeName), region);
        dv.setSuppressDropDownArrow(true);
        dv.setShowErrorBox(true);
        sheet.addValidationData(dv);

        // Cột mã: VLOOKUP theo tên đã chọn (người dùng vẫn có thể gõ đè mã trực tiếp)
        String nameColLetter = org.apache.poi.ss.util.CellReference.convertNumToColString(nameCol);
        for (int r = firstDataRow; r <= lastDataRow; r++) {
            Row row = sheet.getRow(r) == null ? sheet.createRow(r) : sheet.getRow(r);
            String ref = nameColLetter + (r + 1);
            row.createCell(nameCol + 1).setCellFormula(
                    "IF(" + ref + "=\"\",\"\",IFERROR(VLOOKUP(" + ref + "," + lookupRef + ",2,FALSE),\"\"))");
        }
    }

    // ── Mẫu tăng ca hàng loạt (OvertimeApply_add_Template) ───────────────────
    /** Cột trên sheet Template của OvertimeApply_add_Template.xlsx (0-based). */
    private static final int OT_COL_CAR_NAME = 9;
    private static final int OT_COL_CAR_CODE = 10;
    private static final int OT_COL_CAR_DETAIL_NAME = 11;
    private static final int OT_COL_CAR_DETAIL_CODE = 12;

    @Override
    public Workbook buildOvertimeApplyTemplate(List<String[]> cars, List<String[]> carDetails) {
        // File mẫu có sẵn 19 cột nhưng chưa có danh mục xe/điểm đón -> bổ sung bằng code:
        // J/K = Tên xe / Mã xe, L/M = Điểm đưa đón / Mã điểm (dropdown + VLOOKUP), sheet TemplateCode.
        String templateName = "OvertimeApply_add_Template";
        log.info("Build overtime-apply template cars={} carDetails={}",
                cars == null ? 0 : cars.size(), carDetails == null ? 0 : carDetails.size());
        XSSFWorkbook wb;
        try {
            wb = new XSSFWorkbook(new ClassPathResource("templates/" + templateName + ".xlsx").getInputStream());
        } catch (IOException e) {
            log.error("Failed to load template from classpath templateName={}", templateName, e);
            throw new RuntimeException("Không thể đọc file mẫu " + templateName + ".xlsx.", e);
        }
        try {
            Sheet sheet = wb.getSheet("Template") != null ? wb.getSheet("Template") : wb.getSheetAt(0);
            Sheet codeSheet = wb.getSheet("TemplateCode") != null ? wb.getSheet("TemplateCode") : wb.createSheet("TemplateCode");
            Row header = sheet.getRow(0) == null ? sheet.createRow(0) : sheet.getRow(0);
            setHeaderText(header, OT_COL_CAR_NAME, "Tên xe");
            setHeaderText(header, OT_COL_CAR_CODE, "Mã xe");
            setHeaderText(header, OT_COL_CAR_DETAIL_NAME, "Điểm đưa/đón");
            setHeaderText(header, OT_COL_CAR_DETAIL_CODE, "Mã điểm đưa/đón");
            org.apache.poi.ss.usermodel.CellStyle headerStyle = header.getCell(0) == null ? null : header.getCell(0).getCellStyle();
            // Dòng 2 là dữ liệu mẫu: bắt đầu từ dòng 2 để người dùng sửa luôn dòng mẫu.
            addCodeLookup(wb, sheet, codeSheet, 0, OT_COL_CAR_NAME, "Tên xe", "Mã xe",
                    cars, headerStyle, 1, IMPORT_TEMPLATE_ROWS);
            addCodeLookup(wb, sheet, codeSheet, 1, OT_COL_CAR_DETAIL_NAME, "Điểm đưa/đón", "Mã điểm đưa/đón",
                    carDetails, headerStyle, 1, IMPORT_TEMPLATE_ROWS);
            wb.setForceFormulaRecalculation(true);
            return wb;
        } catch (RuntimeException e) {
            log.error("Failed to build overtime-apply template", e);
            try {
                wb.close();
            } catch (IOException ignored) {
                // bỏ qua
            }
            throw e;
        }
    }

    private void setHeaderText(Row header, int col, String text) {
        Cell cell = header.getCell(col) == null ? header.createCell(col) : header.getCell(col);
        cell.setCellValue(text);
    }

    private org.apache.poi.ss.usermodel.CellStyle createHeaderStyle(XSSFWorkbook wb, org.apache.poi.ss.usermodel.Font font) {
        org.apache.poi.ss.usermodel.CellStyle style = wb.createCellStyle();
        style.setFont(font);
        style.setWrapText(true);
        style.setAlignment(org.apache.poi.ss.usermodel.HorizontalAlignment.CENTER);
        style.setVerticalAlignment(org.apache.poi.ss.usermodel.VerticalAlignment.CENTER);
        style.setFillForegroundColor(org.apache.poi.ss.usermodel.IndexedColors.GREY_25_PERCENT.getIndex());
        style.setFillPattern(org.apache.poi.ss.usermodel.FillPatternType.SOLID_FOREGROUND);
        style.setBorderBottom(org.apache.poi.ss.usermodel.BorderStyle.THIN);
        style.setBorderTop(org.apache.poi.ss.usermodel.BorderStyle.THIN);
        style.setBorderLeft(org.apache.poi.ss.usermodel.BorderStyle.THIN);
        style.setBorderRight(org.apache.poi.ss.usermodel.BorderStyle.THIN);
        return style;
    }

    /** Số dòng dữ liệu được dựng sẵn dropdown + công thức mã trong file mẫu import. */
    private static final int IMPORT_TEMPLATE_ROWS = 500;

    /**
     * Cột "tên" có dropdown (cột mã = cột tên + 1), theo đúng thứ tự groups trong
     * ExcelController#loadStartPointGroups(): D,F,H,J,L,N,P,R,T,W.
     */
    private static final int[] START_POINT_NAME_COLS = { 3, 5, 7, 9, 11, 13, 15, 17, 19, 22 };

    /**
     * Tiêu đề 24 cột A..X – khớp HrRecruitManageServiceImpl#importBatchExcel
     * (port importExperienceTempHAE dự án cũ, gồm cả TRANS_REASON, PAY_STEP_NO).
     */
    private static final String[] START_POINT_HEADERS = {
        "Mã NV",                              // A
        "Họ tên",                             // B
        "Ngày hiệu lực (YYYY/MM/DD)",         // C
        "Loại điều động",                     // D
        "Mã loại điều động",                  // E
        "Lý do điều động",                    // F
        "Mã lý do",                           // G
        "Bộ phận",                            // H
        "Mã bộ phận",                         // I
        "Nhóm nhân viên",                     // J
        "Mã nhóm NV",                         // K
        "Chức vụ",                            // L
        "Mã chức vụ",                         // M
        "Chức danh",                          // N
        "Mã chức danh",                       // O
        "Loại nhân viên",                     // P
        "Mã loại NV",                         // Q
        "Công việc",                          // R
        "Mã công việc",                       // S
        "Mã chi phí (tên)",                   // T
        "Mã chi phí",                         // U
        "Ghi chú",                            // V
        "Bậc lương",                          // W
        "Mã bậc lương"                        // X
    };

    /**
     * Cột "tên" có dropdown (cột mã = cột tên + 1), theo đúng thứ tự groups trong
     * ExcelController#loadNewEmpGroups(): G,I,K,M,O,Q,S,U,W,Y,AG,AI,AK,AM,AV,BA,BD,BH,BJ.
     */
    private static final int[] NEW_EMP_NAME_COLS = { 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 32, 34, 36, 38,
        47, 52, 55, 59, 61 };

    /**
     * Tiêu đề 64 cột A..BL – khớp HrRecruitManageServiceImpl#importRblBatchExcel.
     * AT..BL: trường HAE bổ sung, port importRecruitTempHAE dự án cũ.
     */
    private static final String[] NEW_EMP_HEADERS = {
        "Mã NV",                              // A
        "Họ tên (tiếng Việt)",                // B
        "Họ tên (tiếng Anh)",                 // C
        "Ngày sinh (YYYY/MM/DD)",             // D
        "Ngày vào làm (YYYY/MM/DD)",          // E
        "Ngày hết thử việc (YYYY/MM/DD)",     // F
        "Loại nhập",                          // G
        "Mã loại nhập",                       // H
        "Chi tiết loại nhập",                 // I
        "Mã chi tiết",                        // J
        "Bộ phận",                            // K
        "Mã bộ phận",                         // L
        "Chức vụ",                            // M
        "Mã chức vụ",                         // N
        "Công việc",                          // O
        "Mã công việc",                       // P
        "Nhóm nhân viên",                     // Q
        "Mã nhóm NV",                         // R
        "Loại nhân viên",                     // S
        "Mã loại NV",                         // T
        "Chức danh",                          // U
        "Mã chức danh",                       // V
        "Mã chi phí (tên)",                   // W
        "Mã chi phí",                         // X
        "Trình độ học vấn",                   // Y
        "Mã trình độ",                        // Z
        "Tháng tốt nghiệp (MM/YYYY)",         // AA – HAE dự án cũ lưu END_DATE dạng MM/yyyy
        "Trường",                             // AB
        "Chuyên ngành",                       // AC
        "Số CMND/CCCD",                       // AD
        "Ngày cấp (YYYY/MM/DD)",              // AE
        "Nơi cấp",                            // AF
        "Giới tính",                          // AG
        "Mã giới tính",                       // AH
        "Quốc tịch",                          // AI
        "Mã quốc tịch",                       // AJ
        "Dân tộc",                            // AK
        "Mã dân tộc",                         // AL
        "Tình trạng hôn nhân",                // AM
        "Mã hôn nhân",                        // AN
        "Email cá nhân",                      // AO
        "Điện thoại nhà",                     // AP
        "Điện thoại cá nhân",                 // AQ
        "Địa chỉ hiện tại",                   // AR
        "Hộ khẩu thường trú",                 // AS
        "Ngày thăng chức (YYYY/MM/DD)",       // AT
        "Hưởng full lương (Y/N)",             // AU
        "Bậc lương",                          // AV
        "Mã bậc lương",                       // AW
        "Tháng nhập học (MM/YYYY)",           // AX
        "Trường (tiếng Anh)",                 // AY
        "Chuyên ngành (tiếng Anh)",           // AZ
        "Xếp loại tốt nghiệp",                // BA
        "Mã xếp loại",                        // BB
        "Điểm trung bình",                    // BC
        "Ngoại ngữ",                          // BD
        "Mã ngoại ngữ",                       // BE
        "Email công ty",                      // BF
        "EagleM ID",                          // BG
        "Ca làm việc",                        // BH
        "Mã ca làm việc",                     // BI
        "Vị trí làm việc",                    // BJ
        "Mã vị trí",                          // BK
        "Số hồ sơ"                            // BL
    };

    @Override
    public Workbook buildCardRecordTemplate() {
        XSSFWorkbook wb = new XSSFWorkbook();
        XSSFSheet sheet = wb.createSheet("Template");
        Row headerRow = sheet.createRow(0);
        String[] headers = {
            "Mã nhân viên", "Họ tên", "Ngày công (YYYY/MM/DD)",
            "Ngày quẹt thẻ (YYYY/MM/DD)", "Giờ (HH:MM)", "Loại (IN/OUT)", "Ghi chú"
        };
        for (int i = 0; i < headers.length; i++) {
            headerRow.createCell(i).setCellValue(headers[i]);
            sheet.setColumnWidth(i, 6000);
        }
        // Dòng ví dụ
        Row exampleRow = sheet.createRow(1);
        exampleRow.createCell(0).setCellValue("43000001");
        exampleRow.createCell(1).setCellValue("Nguyễn Văn A");
        exampleRow.createCell(2).setCellValue("2026/01/01");
        exampleRow.createCell(3).setCellValue("2026/01/01");
        exampleRow.createCell(4).setCellValue("08:00");
        exampleRow.createCell(5).setCellValue("OUT");
        exampleRow.createCell(6).setCellValue("Ghi chú");
        return wb;
    }
}
