package com.ait.hrm.recruit.service.impl;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.text.ParseException;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Date;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.function.BiConsumer;

import org.apache.poi.ss.usermodel.BorderStyle;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellType;
import org.apache.poi.ss.usermodel.DataFormatter;
import org.apache.poi.ss.usermodel.DataValidation;
import org.apache.poi.ss.usermodel.DataValidationConstraint;
import org.apache.poi.ss.usermodel.DataValidationHelper;
import org.apache.poi.ss.usermodel.DateUtil;
import org.apache.poi.ss.usermodel.FillPatternType;
import org.apache.poi.ss.usermodel.FormulaEvaluator;
import org.apache.poi.ss.usermodel.IndexedColors;
import org.apache.poi.ss.usermodel.Name;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.util.CellRangeAddressList;
import org.apache.poi.ss.util.CellReference;
import org.apache.poi.xssf.usermodel.XSSFCellStyle;
import org.apache.poi.xssf.usermodel.XSSFFont;
import org.apache.poi.xssf.usermodel.XSSFSheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import com.ait.exception.BusinessException;
import com.ait.exception.ValidationException;
import com.ait.hrm.recruit.dto.RecApprovalRequest;
import com.ait.hrm.recruit.dto.RecEmployeeDto;
import com.ait.hrm.recruit.dto.RecEmployeeSaveRequest;
import com.ait.hrm.recruit.dto.RecInterviewerDto;
import com.ait.hrm.recruit.dto.RecScheduleSaveRequest;
import com.ait.hrm.recruit.dto.RecSearchRequest;
import com.ait.hrm.recruit.mapper.HrRecruitMapper;
import com.ait.hrm.recruit.service.HrRecruitService;
import com.ait.sy.basicMaintenance.dto.SyCodeDto;
import com.ait.sy.basicMaintenance.service.SyCodeService;
import com.ait.util.excel.ExcelUploadUtil;

@Service
public class HrRecruitServiceImpl implements HrRecruitService {

    private static final Logger log = LoggerFactory.getLogger(HrRecruitServiceImpl.class);

    /** Thư mục con chứa CV ứng viên (bản cũ: /resources/temp/recFiles/...). */
    private static final String REC_FILE_DIR = "recFiles";
    private static final String LEGACY_FILE_PREFIX = "/resources/temp/";
    private static final long MAX_CV_SIZE = 20L * 1024L * 1024L;

    /** REC_TYPE: 1 = sắp xếp phỏng vấn, 2 = lưu trữ (resumeSelection). */
    private static final String REC_TYPE_INTERVIEW = "1";
    private static final String REC_TYPE_RESERVE = "2";

    // Mã cha SY_CODE dùng trong form / file mẫu import (giống addSingleRecPageHub.jsp & file mẫu cũ)
    private static final String CODE_SEX = "1324";
    private static final String CODE_NATIONALITY = "870";
    private static final String CODE_MARITAL = "1709";
    private static final String CODE_EDU = "13769";
    private static final String CODE_GRAD_ACHIEVEMENT = "14014324";
    private static final String CODE_LANGUAGE = "14015514";

    private static final String SHEET_TEMPLATE = "Template";
    private static final String SHEET_CODE = "TemplateCode";
    private static final int TEMPLATE_INPUT_ROWS = 500;

    @Autowired
    private HrRecruitMapper mapper;

    @Autowired
    private SyCodeService syCodeService;

    @Value("${app.file.upload.path:D:/JEUS7.0/resource/HAE_HR/resources/fileUpload}")
    private String fileUploadPath;

    // ═══════════════════ addRecPageHub ═══════════════════

    @Override
    @Transactional(readOnly = true)
    public List<RecEmployeeDto> getRecPageList(RecSearchRequest req) {
        try {
            return mapper.selectRecPageList(req);
        } catch (Exception e) {
            log.error("Lỗi lấy danh sách hồ sơ ứng viên, điều kiện={}", req, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public RecEmployeeDto getRecPageInfo(String recEmployeeNo) throws BusinessException {
        try {
            RecEmployeeDto dto = mapper.selectRecPageInfo(recEmployeeNo);
            if (dto == null) {
                throw new BusinessException("recruit.msg.notFound", "Không tìm thấy hồ sơ ứng viên.");
            }
            return dto;
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            log.error("Lỗi lấy chi tiết hồ sơ ứng viên recEmployeeNo={}", recEmployeeNo, e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public String saveRecEmployee(RecEmployeeSaveRequest req) throws ValidationException {
        try {
            // Bản cũ đổi ngày dd/MM/yyyy -> yyyy/MM/dd trước khi lưu (AddRecPageHubSerImpl#addEditRecPageInfoHub)
            req.setEmpBirthdayDb(toDbDate(req.getEmpBirthday(), "main.home.message.chushengriqi"));
            req.setIdcardStartDateDb(toDbDate(req.getIdcardStartDate(), "hr.viewDisabled.title.DISABLED_AFFIRM_DATE"));
            req.setInterviewPeriodDb(toDbDate(req.getInterviewPeriod(), "hrm.addRecPage.interviewPeriod.k"));
            if (!StringUtils.hasText(req.getFilePath())) {
                req.setFilePath(null);
                req.setFileName(null);
            }
            if (StringUtils.hasText(req.getRecEmployeeNo())) {
                log.info("Cập nhật hồ sơ ứng viên recEmployeeNo={}", req.getRecEmployeeNo());
                mapper.updateRecEmployee(req);
            } else {
                req.setRecEmployeeNo(mapper.nextRecEmployeeNo());
                log.info("Thêm hồ sơ ứng viên recEmployeeNo={}", req.getRecEmployeeNo());
                mapper.insertRecEmployee(req);
            }
            return req.getRecEmployeeNo();
        } catch (ValidationException e) {
            throw e;
        } catch (Exception e) {
            log.error("Lỗi lưu hồ sơ ứng viên recEmployeeNo={}", req.getRecEmployeeNo(), e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void deleteRecEmployee(String recEmployeeNo) throws ValidationException {
        if (!StringUtils.hasText(recEmployeeNo)) {
            throw new ValidationException("recruit.msg.selectResume", "Vui lòng chọn hồ sơ ứng viên.");
        }
        try {
            log.info("Xóa (ACTIVITY=0) hồ sơ ứng viên recEmployeeNo={}", recEmployeeNo);
            mapper.deactivateRecEmployee(recEmployeeNo);
        } catch (Exception e) {
            log.error("Lỗi xóa hồ sơ ứng viên recEmployeeNo={}", recEmployeeNo, e);
            throw e;
        }
    }

    @Override
    public Map<String, String> uploadCvFile(MultipartFile file) throws ValidationException {
        validateCvFile(file);
        try {
            String originalName = cleanFileName(file.getOriginalFilename());
            String storedPath = storeCvFile(file, originalName);
            Map<String, String> result = new HashMap<>();
            result.put("filePath", storedPath);
            result.put("fileName", originalName);
            return result;
        } catch (IOException e) {
            log.error("Lỗi lưu file CV {}", file.getOriginalFilename(), e);
            throw new IllegalStateException("Không lưu được file", e);
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Map<String, Object> uploadCvBatch(List<MultipartFile> files) throws ValidationException {
        if (files == null || files.isEmpty()) {
            throw new ValidationException("js.upload.msg.selectFile", "Vui lòng chọn file");
        }
        for (MultipartFile f : files) {
            validateCvFile(f);
        }
        int updated = 0;
        List<String> unmatched = new ArrayList<>();
        try {
            for (MultipartFile f : files) {
                String originalName = cleanFileName(f.getOriginalFilename());
                // Bản cũ: số CMND = phần tên file trước dấu chấm đầu tiên (NoticeManageDAOImpl#uploadAttPhoto)
                int dot = originalName.indexOf('.');
                String certNumber = (dot >= 0 ? originalName.substring(0, dot) : originalName).trim();
                if (certNumber.isEmpty()) {
                    unmatched.add(originalName);
                    continue;
                }
                String storedPath = storeCvFile(f, originalName);
                int cnt = mapper.updateCvByCertNumber(certNumber, storedPath, originalName);
                if (cnt > 0) {
                    updated += cnt;
                } else {
                    unmatched.add(originalName);
                }
            }
            log.info("Upload CV hàng loạt: {} file, cập nhật {} hồ sơ, không khớp {}", files.size(), updated, unmatched);
        } catch (IOException e) {
            log.error("Lỗi lưu file CV hàng loạt", e);
            throw new IllegalStateException("Không lưu được file", e);
        }
        Map<String, Object> result = new HashMap<>();
        result.put("updated", updated);
        result.put("unmatched", unmatched);
        return result;
    }

    @Override
    @Transactional(readOnly = true)
    public Path resolveCvFile(String recEmployeeNo) throws BusinessException {
        RecEmployeeDto info = getRecPageInfo(recEmployeeNo);
        String filePath = info.getFilePath();
        if (!StringUtils.hasText(filePath)) {
            throw new BusinessException("recruit.msg.fileNotFound", "Không tìm thấy file.");
        }
        // Đường dẫn bản cũ "/resources/temp/recFiles/<id>/<uuid>" -> "<upload>/recFiles/<id>/<uuid>"
        String relative = filePath.startsWith(LEGACY_FILE_PREFIX) ? filePath.substring(LEGACY_FILE_PREFIX.length()) : filePath;
        relative = relative.replace('\\', '/');
        while (relative.startsWith("/")) {
            relative = relative.substring(1);
        }
        Path base = Paths.get(fileUploadPath).toAbsolutePath().normalize();
        Path target = base.resolve(relative).normalize();
        if (!target.startsWith(base) || !Files.isRegularFile(target)) {
            log.warn("Không tìm thấy file CV recEmployeeNo={}, path={}", recEmployeeNo, target);
            throw new BusinessException("recruit.msg.fileNotFound", "Không tìm thấy file.");
        }
        return target;
    }

    // ── Excel mẫu / import (thay /pa/excelExport/downloadExcelAddRecTemplate & /pa/excelImport/importRecPageTemp) ──

    /** Cột file mẫu import (thứ tự theo AddBatch_RecPage.xls - nhánh HAE). */
    private static final class ImportColumn {
        final String header;
        final int width;
        final String codeParent;
        final boolean date;
        final BiConsumer<RecEmployeeSaveRequest, String> setter;

        ImportColumn(String header, int width, String codeParent, boolean date,
                     BiConsumer<RecEmployeeSaveRequest, String> setter) {
            this.header = header;
            this.width = width;
            this.codeParent = codeParent;
            this.date = date;
            this.setter = setter;
        }
    }

    private static final List<ImportColumn> IMPORT_COLUMNS = Collections.unmodifiableList(java.util.Arrays.asList(
            new ImportColumn("Họ tên (*)", 25, null, false, RecEmployeeSaveRequest::setEmpName),
            new ImportColumn("CMND", 16, null, false, RecEmployeeSaveRequest::setCertNumber),
            new ImportColumn("Ngày cấp (dd/MM/yyyy)", 14, null, true, RecEmployeeSaveRequest::setIdcardStartDate),
            new ImportColumn("Nơi cấp", 20, null, false, RecEmployeeSaveRequest::setIdcardAddress),
            new ImportColumn("Ngày sinh (dd/MM/yyyy)", 14, null, true, RecEmployeeSaveRequest::setEmpBirthday),
            new ImportColumn("Nơi sinh", 25, null, false, RecEmployeeSaveRequest::setEmpAddress),
            new ImportColumn("Điện thoại (*)", 15, null, false, RecEmployeeSaveRequest::setEmpTelphone),
            new ImportColumn("Giới tính", 12, CODE_SEX, false, RecEmployeeSaveRequest::setSexCode),
            new ImportColumn("Quốc tịch", 15, CODE_NATIONALITY, false, RecEmployeeSaveRequest::setNationalityCode),
            new ImportColumn("Tình trạng hôn nhân", 16, CODE_MARITAL, false, RecEmployeeSaveRequest::setMaritalStatusCode),
            new ImportColumn("Trường tốt nghiệp", 25, null, false, RecEmployeeSaveRequest::setFinalSchool),
            new ImportColumn("Trình độ học vấn", 18, CODE_EDU, false, RecEmployeeSaveRequest::setFinalEduCode),
            new ImportColumn("Chuyên ngành", 20, null, false, RecEmployeeSaveRequest::setSubject),
            new ImportColumn("Ngày tốt nghiệp (MM/yyyy)", 14, null, false, RecEmployeeSaveRequest::setFinalGradDate),
            new ImportColumn("Xếp loại TN", 14, CODE_GRAD_ACHIEVEMENT, false, RecEmployeeSaveRequest::setGraduationAchievement),
            new ImportColumn("Điểm TB", 10, null, false, RecEmployeeSaveRequest::setAverageScore),
            new ImportColumn("Trình độ ngoại ngữ", 18, CODE_LANGUAGE, false, RecEmployeeSaveRequest::setLanguageAbility),
            new ImportColumn("Kinh nghiệm (năm)", 12, null, false, RecEmployeeSaveRequest::setWorkExperience),
            new ImportColumn("Đơn vị làm việc", 30, null, false, RecEmployeeSaveRequest::setOldCompany),
            new ImportColumn("Đợt tuyển dụng (dd/MM/yyyy)", 16, null, true, RecEmployeeSaveRequest::setInterviewPeriod)));

    @Override
    @Transactional(readOnly = true)
    public XSSFWorkbook buildImportTemplate() {
        try {
            XSSFWorkbook wb = new XSSFWorkbook();
            XSSFCellStyle headerStyle = wb.createCellStyle();
            XSSFFont bold = wb.createFont();
            bold.setBold(true);
            headerStyle.setFont(bold);
            headerStyle.setFillForegroundColor(IndexedColors.GREY_25_PERCENT.getIndex());
            headerStyle.setFillPattern(FillPatternType.SOLID_FOREGROUND);
            headerStyle.setBorderBottom(BorderStyle.THIN);
            headerStyle.setBorderTop(BorderStyle.THIN);
            headerStyle.setBorderLeft(BorderStyle.THIN);
            headerStyle.setBorderRight(BorderStyle.THIN);
            headerStyle.setWrapText(true);
            XSSFCellStyle textStyle = wb.createCellStyle();
            textStyle.setDataFormat(wb.createDataFormat().getFormat("@"));

            XSSFSheet sheet = wb.createSheet(SHEET_TEMPLATE);
            XSSFSheet codeSheet = wb.createSheet(SHEET_CODE);
            Row header = sheet.createRow(0);
            Row codeHeader = codeSheet.createRow(0);
            DataValidationHelper helper = sheet.getDataValidationHelper();
            int codeCol = 0;
            for (int c = 0; c < IMPORT_COLUMNS.size(); c++) {
                ImportColumn col = IMPORT_COLUMNS.get(c);
                Cell cell = header.createCell(c);
                cell.setCellValue(col.header);
                cell.setCellStyle(headerStyle);
                sheet.setColumnWidth(c, col.width * 256);
                sheet.setDefaultColumnStyle(c, textStyle);
                if (col.codeParent == null) {
                    continue;
                }
                // Danh mục mã -> sheet TemplateCode + dropdown theo tên (giống composeTemplateCodeInfo bản cũ)
                List<SyCodeDto> codes = syCodeService.getUseCodeList(col.codeParent);
                codeHeader.createCell(codeCol).setCellValue(col.header);
                for (int i = 0; i < codes.size(); i++) {
                    Row r = codeSheet.getRow(i + 1) != null ? codeSheet.getRow(i + 1) : codeSheet.createRow(i + 1);
                    r.createCell(codeCol).setCellValue(codeLabel(codes.get(i)));
                }
                codeSheet.setColumnWidth(codeCol, 30 * 256);
                String colLetter = CellReference.convertNumToColString(codeCol);
                Name name = wb.createName();
                name.setNameName("REC_CODE_" + col.codeParent);
                name.setRefersToFormula(SHEET_CODE + "!$" + colLetter + "$2:$" + colLetter + "$" + Math.max(2, codes.size() + 1));
                DataValidationConstraint constraint = helper.createFormulaListConstraint("REC_CODE_" + col.codeParent);
                DataValidation dv = helper.createValidation(constraint,
                        new CellRangeAddressList(1, TEMPLATE_INPUT_ROWS, c, c));
                dv.setShowErrorBox(true);
                sheet.addValidationData(dv);
                codeCol++;
            }
            header.setHeightInPoints(32);
            sheet.createFreezePane(1, 1);
            log.info("Tạo file mẫu import hồ sơ ứng viên");
            return wb;
        } catch (Exception e) {
            log.error("Lỗi tạo file mẫu import hồ sơ ứng viên", e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int importRecEmployees(MultipartFile file) throws BusinessException {
        String invalid = ExcelUploadUtil.validate(file);
        if (invalid != null) {
            throw new BusinessException("ar.alert.message.excelimport.importfail", invalid);
        }
        Map<String, Map<String, String>> codeLookup = new HashMap<>();
        for (ImportColumn col : IMPORT_COLUMNS) {
            if (col.codeParent != null && !codeLookup.containsKey(col.codeParent)) {
                codeLookup.put(col.codeParent, buildCodeLookup(syCodeService.getUseCodeList(col.codeParent)));
            }
        }
        List<RecEmployeeSaveRequest> rows = new ArrayList<>();
        List<String> errors = new ArrayList<>();
        try (XSSFWorkbook wb = ExcelUploadUtil.open(file)) {
            Sheet sheet = wb.getSheet(SHEET_TEMPLATE);
            if (sheet == null) {
                sheet = wb.getSheetAt(0);
            }
            FormulaEvaluator evaluator = wb.getCreationHelper().createFormulaEvaluator();
            DataFormatter formatter = new DataFormatter();
            for (int i = 1; i <= sheet.getLastRowNum(); i++) {
                Row row = sheet.getRow(i);
                if (row == null || isBlankRow(row, formatter, evaluator)) {
                    continue;
                }
                RecEmployeeSaveRequest rec = new RecEmployeeSaveRequest();
                for (int c = 0; c < IMPORT_COLUMNS.size(); c++) {
                    ImportColumn col = IMPORT_COLUMNS.get(c);
                    String value = col.date ? dateText(row.getCell(c), formatter, evaluator)
                            : text(row.getCell(c), formatter, evaluator);
                    if (value.isEmpty()) {
                        continue;
                    }
                    if (col.codeParent != null) {
                        String code = codeLookup.get(col.codeParent).get(normalize(value));
                        if (code == null) {
                            errors.add("Dòng " + (i + 1) + ": \"" + col.header + "\" không hợp lệ (" + value + ").");
                            continue;
                        }
                        value = code;
                    }
                    col.setter.accept(rec, value);
                }
                if (!StringUtils.hasText(rec.getEmpName()) || !StringUtils.hasText(rec.getEmpTelphone())) {
                    errors.add("Dòng " + (i + 1) + ": thiếu Họ tên / Điện thoại.");
                    continue;
                }
                try {
                    rec.setEmpBirthdayDb(toDbDate(rec.getEmpBirthday(), "main.home.message.chushengriqi"));
                    rec.setIdcardStartDateDb(toDbDate(rec.getIdcardStartDate(), "hr.viewDisabled.title.DISABLED_AFFIRM_DATE"));
                    rec.setInterviewPeriodDb(toDbDate(rec.getInterviewPeriod(), "hrm.addRecPage.interviewPeriod.k"));
                } catch (ValidationException e) {
                    errors.add("Dòng " + (i + 1) + ": " + e.getUserMessage());
                    continue;
                }
                rows.add(rec);
            }
        } catch (IOException | IllegalArgumentException e) {
            log.error("Lỗi đọc file import hồ sơ ứng viên", e);
            throw new BusinessException("ar.alert.message.excelimport.importfail", "Không đọc được file Excel.", e);
        }
        if (!errors.isEmpty()) {
            log.warn("File import hồ sơ ứng viên có lỗi: {}", errors);
            throw new BusinessException("ar.alert.message.excelimport.importfail", String.join("\n", errors));
        }
        if (rows.isEmpty()) {
            throw new BusinessException("recruit.msg.importNoData", "File không có dòng dữ liệu nào.");
        }
        try {
            for (RecEmployeeSaveRequest rec : rows) {
                rec.setRecEmployeeNo(mapper.nextRecEmployeeNo());
                mapper.insertRecEmployee(rec);
            }
            mapper.deleteEmptyRecEmployee();
            log.info("Import hồ sơ ứng viên: {} dòng", rows.size());
            return rows.size();
        } catch (Exception e) {
            log.error("Lỗi ghi hồ sơ ứng viên khi import", e);
            throw e;
        }
    }

    // ═══════════════════ resumeSelection / resumeSearch ═══════════════════

    @Override
    @Transactional(readOnly = true)
    public List<RecEmployeeDto> getResumeSelectionList(RecSearchRequest req) {
        try {
            // Bản cũ: seach_TYPE mặc định "0" (hồ sơ mới) - ResumeSelectionSerImpl
            if (req.getType() == null) {
                req.setType("0");
            }
            return mapper.selectResumeSelectionList(req);
        } catch (Exception e) {
            log.error("Lỗi lấy danh sách chọn hồ sơ, điều kiện={}", req, e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int updateRecType(List<String> recEmployeeNos, String recType) {
        if (!REC_TYPE_INTERVIEW.equals(recType) && !REC_TYPE_RESERVE.equals(recType)) {
            throw new IllegalArgumentException("recType không hợp lệ: " + recType);
        }
        try {
            int count = 0;
            for (String no : recEmployeeNos) {
                if (StringUtils.hasText(no)) {
                    count += mapper.updateRecType(no.trim(), recType);
                }
            }
            log.info("Cập nhật REC_TYPE={} cho {} hồ sơ", recType, count);
            return count;
        } catch (Exception e) {
            log.error("Lỗi cập nhật trạng thái hồ sơ {} -> {}", recEmployeeNos, recType, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<RecEmployeeDto> getResumeSearchList(RecSearchRequest req) {
        try {
            // Bản cũ đổi đợt tuyển dụng dd/MM/yyyy -> yyyy/MM/dd (ResumeSearchSerImpl)
            req.setInterviewPeriod(toDbDateQuiet(req.getInterviewPeriod()));
            return mapper.selectResumeSearchList(req);
        } catch (Exception e) {
            log.error("Lỗi tra cứu hồ sơ ứng viên, điều kiện={}", req, e);
            throw e;
        }
    }

    // ═══════════════════ interviewSchedule ═══════════════════

    @Override
    @Transactional(readOnly = true)
    public List<RecEmployeeDto> getInterviewScheduleList(RecSearchRequest req) {
        try {
            return mapper.selectInterviewScheduleList(req);
        } catch (Exception e) {
            log.error("Lỗi lấy danh sách sắp xếp phỏng vấn, điều kiện={}", req, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<RecInterviewerDto> searchInterviewer(String keyword) {
        try {
            return mapper.searchInterviewer(keyword == null ? null : keyword.trim());
        } catch (Exception e) {
            log.error("Lỗi tìm người phỏng vấn keyword={}", keyword, e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int saveInterviewSchedule(RecScheduleSaveRequest req) throws ValidationException {
        List<String> interviewers = new ArrayList<>();
        for (String id : req.getInterviewerPersonIds()) {
            if (StringUtils.hasText(id) && !interviewers.contains(id.trim())) {
                interviewers.add(id.trim());
            }
        }
        if (interviewers.isEmpty()) {
            // Bản cũ: throw CommonException("Select Interviewer, Please")
            throw new ValidationException("recruit.msg.selectInterviewer", "Vui lòng chọn người phỏng vấn.");
        }
        for (RecScheduleSaveRequest.Candidate c : req.getCandidates()) {
            if (StringUtils.hasText(c.getInterviewTime()) && !isValidDate(c.getInterviewTime().trim(), "dd/MM/yyyy HH:mm")) {
                throw new ValidationException("recruit.msg.invalidTime",
                        "Thời gian phỏng vấn không hợp lệ (dd/MM/yyyy HH:mm): " + c.getInterviewTime());
            }
        }
        try {
            int count = 0;
            for (RecScheduleSaveRequest.Candidate c : req.getCandidates()) {
                if (!StringUtils.hasText(c.getRecEmployeeNo())) {
                    continue;
                }
                // InterviewScheduleDaoImpl#addRecAffirmInfo + updateRecPageFlag bản cũ
                String recInterviewNo = mapper.nextRecInterviewNo();
                mapper.insertRecInterview(recInterviewNo, c.getRecEmployeeNo());
                for (int i = 0; i < interviewers.size(); i++) {
                    mapper.insertRecAffirm(recInterviewNo, i + 1, interviewers.get(i));
                }
                mapper.updateRecScheduleFlag(c.getRecEmployeeNo(),
                        StringUtils.hasText(c.getInterviewTime()) ? c.getInterviewTime().trim() : null,
                        c.getInterviewAddress());
                count++;
            }
            log.info("Lưu lịch phỏng vấn: {} ứng viên, người phỏng vấn={}", count, interviewers);
            return count;
        } catch (Exception e) {
            log.error("Lỗi lưu lịch phỏng vấn", e);
            throw e;
        }
    }

    // ═══════════════════ interviewProcess ═══════════════════

    @Override
    @Transactional(readOnly = true)
    public List<RecEmployeeDto> getInterviewProcessList(RecSearchRequest req) {
        try {
            if (!StringUtils.hasText(req.getInterStatus())) {
                req.setInterStatus("0");
            }
            return mapper.selectInterviewProcessList(req);
        } catch (Exception e) {
            log.error("Lỗi lấy danh sách duyệt phỏng vấn, điều kiện={}", req, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<RecInterviewerDto> getInterviewAffirmList(String recInterviewNo) {
        try {
            return mapper.selectInterviewAffirmList(recInterviewNo);
        } catch (Exception e) {
            log.error("Lỗi lấy ý kiến phỏng vấn recInterviewNo={}", recInterviewNo, e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int approveInterview(RecApprovalRequest req) {
        try {
            int count = 0;
            for (RecApprovalRequest.Item item : req.getItems()) {
                // InterviewProcessDaoImpl#interviewProcessApproval bản cũ
                int updated = mapper.updateAffirm(item.getRecAffirmNo(), req.getAffirmFlag(),
                        item.getRemark(), item.getScore());
                if (updated == 0) {
                    log.warn("Bỏ qua phiếu phỏng vấn recAffirmNo={} (không phải của người đăng nhập hoặc đã duyệt)",
                            item.getRecAffirmNo());
                    continue;
                }
                if ("1".equals(req.getAffirmFlag())) {
                    Integer isMax = mapper.isMaxAffirmLevel(item.getRecInterviewNo());
                    if (isMax != null && isMax == 1) {
                        mapper.updateInterviewStatus(item.getRecInterviewNo(), req.getAffirmFlag());
                    }
                } else {
                    mapper.updateInterviewStatus(item.getRecInterviewNo(), req.getAffirmFlag());
                }
                count++;
            }
            log.info("Duyệt phỏng vấn affirmFlag={}: {} phiếu", req.getAffirmFlag(), count);
            return count;
        } catch (Exception e) {
            log.error("Lỗi duyệt phỏng vấn affirmFlag={}", req.getAffirmFlag(), e);
            throw e;
        }
    }

    // ═══════════════════ recHrConfirm ═══════════════════

    @Override
    @Transactional(readOnly = true)
    public List<RecEmployeeDto> getHrConfirmList(RecSearchRequest req) {
        try {
            if (!StringUtils.hasText(req.getFinalConfirm())) {
                req.setFinalConfirm("0");
            }
            return mapper.selectHrConfirmList(req);
        } catch (Exception e) {
            log.error("Lỗi lấy danh sách nhân sự xác nhận, điều kiện={}", req, e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int confirmHr(RecApprovalRequest req) throws BusinessException {
        try {
            int count = 0;
            String today = new SimpleDateFormat("dd/MM/yyyy").format(new Date());
            for (RecApprovalRequest.Item item : req.getItems()) {
                // RecHrConfirmDaoImpl#recruitmentHrConfirm bản cũ
                int updated = mapper.updateFinalConfirm(item.getRecInterviewNo(), req.getAffirmFlag(), item.getRemark());
                if (updated == 0) {
                    log.warn("Bỏ qua recInterviewNo={} (đã được xác nhận trước đó)", item.getRecInterviewNo());
                    continue;
                }
                if ("1".equals(req.getAffirmFlag())) {
                    // Duyệt: sinh mã NV + tạo hồ sơ HR_EMPLOYEE_RECRUIT / HR_EDUCATION_RECRUIT
                    Map<String, Object> param = new HashMap<>();
                    param.put("dateStarted", today);
                    param.put("empType", "NORMAL");
                    param.put("postFamily", null);
                    param.put("workArea", null);
                    param.put("message", null);
                    mapper.callGetEmpNo(param);
                    String empid = param.get("message") == null ? null : param.get("message").toString().trim();
                    if (!StringUtils.hasText(empid)) {
                        throw new BusinessException("recruit.msg.empNoFail", "Không sinh được mã nhân viên.");
                    }
                    String personId = mapper.nextPersonId();
                    mapper.insertEmployeeRecruit(personId, empid);
                    mapper.updateEmployeeRecruitFromRec(personId, item.getRecInterviewNo());
                    mapper.insertEducationRecruit(personId);
                    mapper.updateEducationRecruitFromRec(personId, item.getRecInterviewNo());
                    log.info("Nhân sự xác nhận recInterviewNo={} -> personId={}, empid={}",
                            item.getRecInterviewNo(), personId, empid);
                }
                count++;
            }
            log.info("Nhân sự xác nhận affirmFlag={}: {} hồ sơ", req.getAffirmFlag(), count);
            return count;
        } catch (BusinessException e) {
            log.error("Lỗi nhân sự xác nhận: {}", e.getUserMessage(), e);
            throw e;
        } catch (Exception e) {
            log.error("Lỗi nhân sự xác nhận affirmFlag={}", req.getAffirmFlag(), e);
            throw e;
        }
    }

    // ═══════════════════ Hỗ trợ ═══════════════════

    /** dd/MM/yyyy (hoặc yyyy/MM/dd) -> yyyy/MM/dd; rỗng -> null; sai định dạng -> ValidationException. */
    private String toDbDate(String value, String fieldKey) throws ValidationException {
        if (!StringUtils.hasText(value)) {
            return null;
        }
        String v = value.trim();
        for (String pattern : new String[]{"dd/MM/yyyy", "yyyy/MM/dd"}) {
            if (isValidDate(v, pattern)) {
                return reformat(v, pattern);
            }
        }
        throw new ValidationException(fieldKey, "Ngày không hợp lệ (dd/MM/yyyy): " + v);
    }

    private String toDbDateQuiet(String value) {
        try {
            return toDbDate(value, "common.invalidDate");
        } catch (ValidationException e) {
            return null;
        }
    }

    private static boolean isValidDate(String value, String pattern) {
        SimpleDateFormat f = new SimpleDateFormat(pattern);
        f.setLenient(false);
        try {
            Date d = f.parse(value);
            return f.format(d).equals(value);
        } catch (ParseException e) {
            return false;
        }
    }

    private static String reformat(String value, String pattern) {
        SimpleDateFormat in = new SimpleDateFormat(pattern);
        in.setLenient(false);
        try {
            return new SimpleDateFormat("yyyy/MM/dd").format(in.parse(value));
        } catch (ParseException e) {
            return null;
        }
    }

    private void validateCvFile(MultipartFile file) throws ValidationException {
        if (file == null || file.isEmpty()) {
            throw new ValidationException("js.upload.msg.selectFile", "Vui lòng chọn file");
        }
        if (file.getSize() > MAX_CV_SIZE) {
            throw new ValidationException("common.fileTooLarge", "File vượt quá dung lượng cho phép (20MB)");
        }
    }

    private static String cleanFileName(String rawName) {
        String name = StringUtils.cleanPath(rawName != null ? rawName : "file");
        int slashIdx = Math.max(name.lastIndexOf('/'), name.lastIndexOf('\\'));
        return slashIdx >= 0 ? name.substring(slashIdx + 1) : name;
    }

    /** Lưu file vào &lt;upload&gt;/recFiles/&lt;uuid&gt;.ext, trả về đường dẫn tương đối ghi vào FILE_PATH. */
    private String storeCvFile(MultipartFile file, String originalName) throws IOException {
        int dotIdx = originalName.lastIndexOf('.');
        String ext = dotIdx >= 0 ? originalName.substring(dotIdx) : "";
        String storedName = UUID.randomUUID().toString() + ext;
        Path dir = Paths.get(fileUploadPath, REC_FILE_DIR);
        if (!Files.exists(dir)) {
            Files.createDirectories(dir);
        }
        try (InputStream in = file.getInputStream()) {
            Files.copy(in, dir.resolve(storedName), StandardCopyOption.REPLACE_EXISTING);
        }
        log.info("Lưu file CV {} -> {}/{}", originalName, REC_FILE_DIR, storedName);
        return REC_FILE_DIR + "/" + storedName;
    }

    private static String codeLabel(SyCodeDto c) {
        return StringUtils.hasText(c.getCodeName()) ? c.getCodeName()
                : (StringUtils.hasText(c.getNameVi()) ? c.getNameVi() : c.getCodeNo());
    }

    /** Tra mã theo: mã, tên hiển thị, tên vi/en/zh/ko (không phân biệt hoa thường). */
    private static Map<String, String> buildCodeLookup(List<SyCodeDto> codes) {
        Map<String, String> lookup = new LinkedHashMap<>();
        for (SyCodeDto c : codes) {
            for (String key : new String[]{c.getCodeNo(), c.getCodeName(), c.getNameVi(), c.getNameEn(),
                    c.getNameZh(), c.getNameKo()}) {
                if (StringUtils.hasText(key)) {
                    lookup.putIfAbsent(normalize(key), c.getCodeNo());
                }
            }
        }
        return lookup;
    }

    private static String normalize(String s) {
        return s.trim().toUpperCase(Locale.ROOT);
    }

    private static boolean isBlankRow(Row row, DataFormatter formatter, FormulaEvaluator evaluator) {
        for (int c = 0; c < IMPORT_COLUMNS.size(); c++) {
            if (!text(row.getCell(c), formatter, evaluator).isEmpty()) {
                return false;
            }
        }
        return true;
    }

    private static String text(Cell cell, DataFormatter formatter, FormulaEvaluator evaluator) {
        if (cell == null) {
            return "";
        }
        return formatter.formatCellValue(cell, evaluator).trim();
    }

    /** Ô ngày: nếu là kiểu ngày Excel thì đổi sang dd/MM/yyyy, ngược lại lấy chuỗi. */
    private static String dateText(Cell cell, DataFormatter formatter, FormulaEvaluator evaluator) {
        if (cell == null) {
            return "";
        }
        if (cell.getCellType() == CellType.NUMERIC && DateUtil.isCellDateFormatted(cell)) {
            return new SimpleDateFormat("dd/MM/yyyy").format(cell.getDateCellValue());
        }
        return text(cell, formatter, evaluator);
    }
}
