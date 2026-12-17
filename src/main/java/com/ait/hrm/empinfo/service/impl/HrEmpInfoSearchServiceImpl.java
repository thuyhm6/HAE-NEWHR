package com.ait.hrm.empinfo.service.impl;

import com.ait.exception.BusinessException;
import com.ait.hrm.empinfo.dto.EmpInfoImportRow;
import com.ait.hrm.empinfo.dto.EmpInfoSearchRequest;
import com.ait.hrm.empinfo.dto.EmpInfoSearchRowDto;
import com.ait.hrm.empinfo.mapper.HrEmpInfoSearchMapper;
import com.ait.hrm.empinfo.service.HrEmpInfoSearchService;
import com.ait.sy.basicMaintenance.dto.SyCodeDto;
import com.ait.sy.basicMaintenance.service.SyCodeService;
import com.ait.util.excel.ExcelUploadUtil;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.CellType;
import org.apache.poi.ss.usermodel.DataFormatter;
import org.apache.poi.ss.usermodel.DataValidation;
import org.apache.poi.ss.usermodel.DataValidationConstraint;
import org.apache.poi.ss.usermodel.DataValidationHelper;
import org.apache.poi.ss.usermodel.DateUtil;
import org.apache.poi.ss.usermodel.FillPatternType;
import org.apache.poi.ss.usermodel.Font;
import org.apache.poi.ss.usermodel.FormulaEvaluator;
import org.apache.poi.ss.usermodel.IndexedColors;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.ss.util.CellRangeAddressList;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.ByteArrayOutputStream;
import java.text.ParseException;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class HrEmpInfoSearchServiceImpl implements HrEmpInfoSearchService {

    private static final Logger log = LoggerFactory.getLogger(HrEmpInfoSearchServiceImpl.class);

    /** SY_CODE cha của danh mục trong bản mẫu (giống ExcelExportCtroller bản cũ). */
    private static final String REWARD_TYPE_PARENT = "14014334";
    private static final String PUNISH_CODE_PARENT = "13997";
    private static final String DEGREE_CODE_PARENT = "13769";

    /** Số dòng dữ liệu được gắn dropdown / công thức trong bản mẫu. */
    private static final int TEMPLATE_ROWS = 500;
    private static final String CODE_SEP = " > ";

    private static final String[] REWARD_HEADERS = {
        "ID NUMBER", "NAME", "REWARD DATE (DD/MM/YYYY)", "REWARD TYPE (Code/Name)", "REWARD TYPE", "REWARD TYPE",
        "OTHER TYPE", "REWARD DEPARTMENT", "REWARD", "SCORE", "REMARK", "SHOW ON HRCARD (Y/N)"};
    private static final String[] PUNISHMENT_HEADERS = {
        "ID NUMBER", "NAME", "DISCIPLINE DATE (DD/MM/YYYY)", "DISCIPLINE TYPE (Code/Name)", "DISCIPLINE TYPE",
        "DISCIPLINE TYPE", "RELEASE_DATE", "DISCIPLINE DEPARTMENT", "DISCIPLINE REASON", "SALARY REDUCTION DAY",
        "END DATE", "SCORE", "REMARK", "SHOW ON HRCARD (Y/N)"};
    private static final String[] EDUCATION_HEADERS = {
        "ID NUMBER", "NAME", "DEGREE (Code/Name)", "DEGREE CODE", "DEGREE NAME", "INSTITUTION NAME",
        "INSTITUTION NAME (EN)", "START DATE (MM/YYYY)", "END DATE (MM/YYYY)", "SUBJECT", "SUBJECT (EN)",
        "SUBJECT SECOND", "DEGREE NUMBER"};

    @Autowired
    private HrEmpInfoSearchMapper mapper;

    @Autowired
    private SyCodeService syCodeService;

    // ======================================================================
    // Tra cứu
    // ======================================================================

    @Override
    @Transactional(readOnly = true)
    public List<EmpInfoSearchRowDto> search(EmpInfoSearchRequest req) throws BusinessException {
        String kind = req == null ? null : req.getKind();
        log.info("Tra cuu thong tin nhan vien kind={}", kind);
        try {
            normalize(req);
            switch (kind == null ? "" : kind) {
                case "emergencyAddress":
                    return mapper.selectEmergencyAddress(req);
                case "family":
                    return mapper.selectFamily(req);
                case "experience":
                    return mapper.selectExperience(req);
                case "education":
                    return mapper.selectEducation(req);
                case "bid":
                    return mapper.selectBid(req);
                case "grade":
                    return mapper.selectGrade(req);
                case "address":
                    return mapper.selectAddress(req);
                case "recognition":
                    return mapper.selectRecognition(req);
                case "punishment":
                    return mapper.selectPunishment(req);
                case "retire":
                    return mapper.selectRetire(req);
                case "language":
                    return mapper.selectForeignLanguage(req);
                case "compliance":
                    return mapper.selectCompliance(req);
                default:
                    throw new BusinessException("INVALID_KIND", "Loại tra cứu không hợp lệ: " + kind);
            }
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            log.error("Loi tra cuu thong tin nhan vien kind={}", kind, e);
            throw e;
        }
    }

    /** Chuỗi rỗng -> null để các điều kiện &lt;if&gt; trong mapper bỏ qua. */
    private void normalize(EmpInfoSearchRequest r) throws BusinessException {
        if (r == null) {
            throw new BusinessException("INVALID_REQUEST", "Thiếu điều kiện tra cứu.");
        }
        r.setKeyword(trim(r.getKeyword()));
        r.setDeptNo(trim(r.getDeptNo()));
        r.setLowerDept("Y".equals(r.getLowerDept()) ? "Y" : null);
        r.setPostFamily(trim(r.getPostFamily()));
        r.setGradeNo(trim(r.getGradeNo()));
        r.setMainBusiness(trim(r.getMainBusiness()));
        r.setEmpTypeCode(trim(r.getEmpTypeCode()));
        r.setEmpOffice(trim(r.getEmpOffice()));
        r.setStartDate(trim(r.getStartDate()));
        r.setEndDate(trim(r.getEndDate()));
        r.setPeriodStart(trim(r.getPeriodStart()));
        r.setPeriodEnd(trim(r.getPeriodEnd()));
        r.setTypeCodes(trim(r.getTypeCodes()));
        r.setMainLiaisonOffice("Y".equals(r.getMainLiaisonOffice()) ? "Y" : null);
        r.setFinalDegree("Y".equals(r.getFinalDegree()) ? "Y" : null);
        r.setFamName(trim(r.getFamName()));
        r.setCpnyName(trim(r.getCpnyName()));
        r.setPosition(trim(r.getPosition()));
        r.setInstitutionName(trim(r.getInstitutionName()));
        r.setSubject(trim(r.getSubject()));
        r.setQualName(trim(r.getQualName()));
        r.setQualLevel(trim(r.getQualLevel()));
        r.setAddressContent(trim(r.getAddressContent()));
        r.setActivity(trim(r.getActivity()));
        r.setYear(trim(r.getYear()));
    }

    // ======================================================================
    // Bản mẫu (thay /pa/excelExport/downloadExcelTemplateReward|Discipline|HAE bản cũ - file .xls cố định)
    // ======================================================================

    @Override
    @Transactional(readOnly = true)
    public byte[] buildTemplate(String kind) throws BusinessException {
        log.info("Tao ban mau import kind={}", kind);
        try (XSSFWorkbook wb = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            if (IMPORT_RECOGNITION.equals(kind)) {
                writeTemplate(wb, REWARD_HEADERS, 3, REWARD_TYPE_PARENT);
            } else if (IMPORT_PUNISHMENT.equals(kind)) {
                writeTemplate(wb, PUNISHMENT_HEADERS, 3, PUNISH_CODE_PARENT);
            } else if (IMPORT_EDUCATION.equals(kind)) {
                writeTemplate(wb, EDUCATION_HEADERS, 2, DEGREE_CODE_PARENT);
            } else {
                throw new BusinessException("INVALID_KIND", "Loại bản mẫu không hợp lệ: " + kind);
            }
            wb.write(out);
            return out.toByteArray();
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            log.error("Loi tao ban mau import kind={}", kind, e);
            throw new BusinessException("TEMPLATE_ERROR", "Không tạo được file bản mẫu.", e);
        }
    }

    /**
     * Sheet "Template": dòng tiêu đề + dropdown "Mã > Tên" tại cột {@code codeCol}; 2 cột kế tiếp là công thức tách mã / tên
     * (cùng vị trí cột với bản mẫu cũ nên file cũ vẫn import được). Sheet "TemplateCode": danh mục SY_CODE.
     */
    private void writeTemplate(Workbook wb, String[] headers, int codeCol, String parentCode) {
        Sheet sheet = wb.createSheet("Template");
        Sheet codeSheet = wb.createSheet("TemplateCode");

        CellStyle headerStyle = wb.createCellStyle();
        Font bold = wb.createFont();
        bold.setBold(true);
        headerStyle.setFont(bold);
        headerStyle.setFillForegroundColor(IndexedColors.GREY_25_PERCENT.getIndex());
        headerStyle.setFillPattern(FillPatternType.SOLID_FOREGROUND);

        Row header = sheet.createRow(0);
        for (int i = 0; i < headers.length; i++) {
            Cell c = header.createCell(i);
            c.setCellValue(headers[i]);
            c.setCellStyle(headerStyle);
            sheet.setColumnWidth(i, (i == codeCol ? 40 : 20) * 256);
        }

        List<SyCodeDto> codes = syCodeService.getUseCodeList(parentCode);
        if (codes == null) {
            codes = Collections.emptyList();
        }
        Row codeHeader = codeSheet.createRow(0);
        codeHeader.createCell(0).setCellValue(headers[codeCol]);
        codeSheet.setColumnWidth(0, 50 * 256);
        for (int i = 0; i < codes.size(); i++) {
            SyCodeDto code = codes.get(i);
            String name = code.getCodeName() != null ? code.getCodeName() : code.getNameVi();
            codeSheet.createRow(i + 1).createCell(0).setCellValue(code.getCodeNo() + CODE_SEP + (name == null ? "" : name));
        }

        if (!codes.isEmpty()) {
            DataValidationHelper helper = sheet.getDataValidationHelper();
            DataValidationConstraint constraint =
                    helper.createFormulaListConstraint("TemplateCode!$A$2:$A$" + (codes.size() + 1));
            DataValidation validation =
                    helper.createValidation(constraint, new CellRangeAddressList(1, TEMPLATE_ROWS, codeCol, codeCol));
            validation.setShowErrorBox(true);
            sheet.addValidationData(validation);
        }

        String colLetter = String.valueOf((char) ('A' + codeCol));
        for (int r = 1; r <= TEMPLATE_ROWS; r++) {
            Row row = sheet.createRow(r);
            String ref = colLetter + (r + 1);
            row.createCell(codeCol + 1).setCellFormula(
                    "IF(" + ref + "=\"\",\"\",IFERROR(LEFT(" + ref + ",FIND(\"" + CODE_SEP + "\"," + ref + ")-1)," + ref + "))");
            row.createCell(codeCol + 2).setCellFormula(
                    "IF(" + ref + "=\"\",\"\",IFERROR(MID(" + ref + ",FIND(\"" + CODE_SEP + "\"," + ref + ")+3,200),\"\"))");
        }
        sheet.createFreezePane(0, 1);
    }

    // ======================================================================
    // Import (thay /pa/excelImport/importExcelData?importFunName=/importRecruitTempReward | /importRecruitTempDiscipline
    // | /importEducationProcess bản cũ)
    // ======================================================================

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Map<String, Object> importExcel(String kind, MultipartFile file) throws BusinessException {
        log.info("Import Excel kind={} file={}", kind, file == null ? null : file.getOriginalFilename());
        Map<String, Object> result = new HashMap<>();
        String fileError = ExcelUploadUtil.validate(file);
        if (fileError != null) {
            return fail(result, "common.importError", fileError, null);
        }
        if (!IMPORT_RECOGNITION.equals(kind) && !IMPORT_PUNISHMENT.equals(kind) && !IMPORT_EDUCATION.equals(kind)) {
            return fail(result, "common.importError", "Loại import không hợp lệ: " + kind, null);
        }

        List<EmpInfoImportRow> rows = new ArrayList<>();
        List<String> errors = new ArrayList<>();
        try (Workbook wb = ExcelUploadUtil.open(file)) {
            Sheet sheet = wb.getSheetAt(0);
            DataFormatter fmt = new DataFormatter(Locale.ROOT);
            FormulaEvaluator evaluator = wb.getCreationHelper().createFormulaEvaluator();
            int start = findDataStartRow(sheet, fmt);
            for (int r = start; r <= sheet.getLastRowNum(); r++) {
                Row row = sheet.getRow(r);
                if (row == null) {
                    continue;
                }
                String empId = text(row, 0, fmt, evaluator);
                if (empId == null) {
                    continue;
                }
                EmpInfoImportRow item = new EmpInfoImportRow();
                item.setRowNo(r + 1);
                item.setEmpId(empId);
                item.setLocalName(text(row, 1, fmt, evaluator));
                if (IMPORT_RECOGNITION.equals(kind)) {
                    readReward(item, row, fmt, evaluator, errors);
                } else if (IMPORT_PUNISHMENT.equals(kind)) {
                    readPunishment(item, row, fmt, evaluator, errors);
                } else {
                    readEducation(item, row, fmt, evaluator, errors);
                }
                if (!IMPORT_EDUCATION.equals(kind)) {
                    String personId = mapper.selectPersonIdByEmpId(empId);
                    if (personId == null) {
                        errors.add(rowMsg(item, "không tìm thấy mã nhân viên " + empId));
                    }
                    item.setPersonId(personId);
                }
                rows.add(item);
            }
        } catch (IllegalArgumentException e) {
            return fail(result, "common.importError", e.getMessage(), null);
        } catch (Exception e) {
            log.error("Loi doc file import kind={}", kind, e);
            return fail(result, "common.importError", "Không đọc được file Excel.", null);
        }

        if (rows.isEmpty()) {
            return fail(result, "common.importError", "File không có dữ liệu.", null);
        }
        if (!errors.isEmpty()) {
            return fail(result, "common.importPartialError", "Dữ liệu không hợp lệ, chưa import dòng nào.", errors);
        }

        try {
            for (EmpInfoImportRow item : rows) {
                if (IMPORT_RECOGNITION.equals(kind)) {
                    mapper.insertReward(item);
                } else if (IMPORT_PUNISHMENT.equals(kind)) {
                    mapper.insertPunishment(item);
                } else {
                    mapper.insertEducationTemp(item);
                }
            }
            String procMessage = null;
            if (IMPORT_EDUCATION.equals(kind)) {
                // Bản cũ: executeProcedure(personInfoImport) với empIds = REGISTER_SEQ (trang này không gửi -> null).
                Map<String, Object> param = new HashMap<>();
                param.put("empIds", null);
                param.put("type", "EDUCATION");
                mapper.callPersonInfoImport(param);
                Object msg = param.get("message");
                procMessage = msg == null ? null : String.valueOf(msg);
                log.info("HR_EMPLOYEE_INFO_IMP EDUCATION message={}", procMessage);
            }
            result.put("success", true);
            result.put("count", rows.size());
            result.put("messageKey", "common.importSuccess");
            result.put("message", procMessage != null && !procMessage.trim().isEmpty() ? procMessage : "Import thành công!");
            return result;
        } catch (Exception e) {
            log.error("Loi ghi du lieu import kind={}", kind, e);
            throw new BusinessException("IMPORT_ERROR", "Lỗi ghi dữ liệu import.", e);
        }
    }

    /** Dòng dữ liệu bắt đầu sau dòng tiêu đề "ID NUMBER" (bản mẫu cũ có 4 dòng ghi chú phía trên); không thấy -> dòng 2. */
    private int findDataStartRow(Sheet sheet, DataFormatter fmt) {
        int last = Math.min(sheet.getLastRowNum(), 15);
        for (int r = 0; r <= last; r++) {
            Row row = sheet.getRow(r);
            if (row != null && row.getCell(0) != null
                    && "ID NUMBER".equalsIgnoreCase(fmt.formatCellValue(row.getCell(0)).trim())) {
                return r + 1;
            }
        }
        return 1;
    }

    /** Cột: 0 mã NV, 2 ngày, 3 "Mã > Tên" (4 mã), 6 loại khác, 7 đơn vị, 8 tiền thưởng, 9 điểm, 10 ghi chú, 11 Y/N. */
    private void readReward(EmpInfoImportRow item, Row row, DataFormatter fmt, FormulaEvaluator ev, List<String> errors) {
        item.setRewardDate(date(item, row, 2, fmt, ev, errors, "ngày khen thưởng", true));
        item.setRewardType(code(row, 3, fmt, ev));
        if (item.getRewardType() == null) {
            errors.add(rowMsg(item, "chưa chọn loại khen thưởng"));
        }
        item.setOtherType(text(row, 6, fmt, ev));
        item.setRewardCnpy(text(row, 7, fmt, ev));
        item.setReward(text(row, 8, fmt, ev));
        item.setScore(text(row, 9, fmt, ev));
        item.setRemarks(text(row, 10, fmt, ev));
        item.setPersonnelCardInquiry(yn(text(row, 11, fmt, ev)));
    }

    /** Cột: 0 mã NV, 2 ngày KL, 3 "Mã > Tên" (4 mã), 6 ngày xóa bỏ, 7 đơn vị, 8 lý do, 9-10 giảm lương từ-đến,
     *  11 điểm, 12 ghi chú, 13 Y/N. */
    private void readPunishment(EmpInfoImportRow item, Row row, DataFormatter fmt, FormulaEvaluator ev, List<String> errors) {
        item.setPunishDate(date(item, row, 2, fmt, ev, errors, "ngày kỷ luật", true));
        item.setPunishCode(code(row, 3, fmt, ev));
        if (item.getPunishCode() == null) {
            errors.add(rowMsg(item, "chưa chọn loại kỷ luật"));
        }
        item.setReleaseDate(date(item, row, 6, fmt, ev, errors, "ngày xóa bỏ", false));
        item.setPunishDepartment(text(row, 7, fmt, ev));
        item.setPunishReason(text(row, 8, fmt, ev));
        item.setPaycutStartDate(date(item, row, 9, fmt, ev, errors, "ngày giảm lương", false));
        item.setPaycutEndDate(date(item, row, 10, fmt, ev, errors, "ngày kết thúc giảm lương", false));
        item.setScore(text(row, 11, fmt, ev));
        item.setRemarks(text(row, 12, fmt, ev));
        item.setPersonnelCardInquiry(yn(text(row, 13, fmt, ev)));
    }

    /** Cột (đúng aliasValueMap bản cũ): 0 mã NV, 1 họ tên, 2 "Mã > Tên" (3 mã), 5-6 tên trường, 7-8 MM/YYYY,
     *  9-11 chuyên ngành, 12 số bằng. */
    private void readEducation(EmpInfoImportRow item, Row row, DataFormatter fmt, FormulaEvaluator ev, List<String> errors) {
        item.setDegreeCode(code(row, 2, fmt, ev));
        item.setInstitutionName(text(row, 5, fmt, ev));
        item.setInstitutionNameEn(text(row, 6, fmt, ev));
        item.setStartDate(monthYear(item, row, 7, fmt, ev, errors, "thời gian bắt đầu"));
        item.setEndDate(monthYear(item, row, 8, fmt, ev, errors, "thời gian kết thúc"));
        item.setSubject(text(row, 9, fmt, ev));
        item.setSubjectEn(text(row, 10, fmt, ev));
        item.setSubjectSecond(text(row, 11, fmt, ev));
        item.setEduDegNum(text(row, 12, fmt, ev));
    }

    // ----- Đọc ô -----

    private String text(Row row, int col, DataFormatter fmt, FormulaEvaluator ev) {
        Cell cell = row.getCell(col);
        if (cell == null) {
            return null;
        }
        return trim(fmt.formatCellValue(cell, ev));
    }

    /** Mã danh mục: ưu tiên cột dropdown "Mã > Tên" (lấy phần mã), nếu trống lấy cột mã kế bên. */
    private String code(Row row, int col, DataFormatter fmt, FormulaEvaluator ev) {
        String combo = text(row, col, fmt, ev);
        if (combo != null) {
            int idx = combo.indexOf(CODE_SEP.trim());
            return trim(idx > 0 ? combo.substring(0, idx) : combo);
        }
        return text(row, col + 1, fmt, ev);
    }

    private String date(EmpInfoImportRow item, Row row, int col, DataFormatter fmt, FormulaEvaluator ev,
                        List<String> errors, String label, boolean required) {
        String v = formatDateCell(row.getCell(col), "dd/MM/yyyy", fmt, ev);
        if (v == null) {
            if (required) {
                errors.add(rowMsg(item, "thiếu " + label));
            }
            return null;
        }
        if (!isValidDate(v, "dd/MM/yyyy")) {
            errors.add(rowMsg(item, label + " không đúng định dạng DD/MM/YYYY (" + v + ")"));
            return null;
        }
        return v;
    }

    private String monthYear(EmpInfoImportRow item, Row row, int col, DataFormatter fmt, FormulaEvaluator ev,
                             List<String> errors, String label) {
        String v = formatDateCell(row.getCell(col), "MM/yyyy", fmt, ev);
        if (v == null) {
            return null;
        }
        if (!isValidDate(v, "MM/yyyy")) {
            errors.add(rowMsg(item, label + " không đúng định dạng MM/YYYY (" + v + ")"));
            return null;
        }
        return v;
    }

    private String formatDateCell(Cell cell, String pattern, DataFormatter fmt, FormulaEvaluator ev) {
        if (cell == null) {
            return null;
        }
        CellType type = cell.getCellType() == CellType.FORMULA ? cell.getCachedFormulaResultType() : cell.getCellType();
        if (type == CellType.NUMERIC && DateUtil.isValidExcelDate(cell.getNumericCellValue())) {
            return new SimpleDateFormat(pattern).format(DateUtil.getJavaDate(cell.getNumericCellValue()));
        }
        return trim(fmt.formatCellValue(cell, ev));
    }

    private boolean isValidDate(String v, String pattern) {
        SimpleDateFormat sdf = new SimpleDateFormat(pattern);
        sdf.setLenient(false);
        try {
            sdf.parse(v);
            return v.length() == pattern.length();
        } catch (ParseException e) {
            return false;
        }
    }

    private String yn(String v) {
        if (v == null) {
            return null;
        }
        String s = v.toUpperCase(Locale.ROOT);
        return "Y".equals(s) || "N".equals(s) ? s : null;
    }

    private String rowMsg(EmpInfoImportRow item, String msg) {
        return "Dòng " + item.getRowNo() + ": " + msg;
    }

    private Map<String, Object> fail(Map<String, Object> result, String key, String message, List<String> errors) {
        result.put("success", false);
        result.put("messageKey", key);
        result.put("message", message);
        if (errors != null) {
            result.put("errors", errors);
        }
        return result;
    }

    private static String trim(String s) {
        if (s == null) {
            return null;
        }
        String t = s.trim();
        return t.isEmpty() ? null : t;
    }
}
