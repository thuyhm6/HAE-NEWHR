package com.ait.pa.workManagement.service.impl;

import com.ait.exception.BusinessException;
import com.ait.pa.workManagement.dto.PaParamUploadCodeDto;
import com.ait.pa.workManagement.dto.PaParamUploadItemDto;
import com.ait.pa.workManagement.dto.PaParamUploadTempDto;
import com.ait.pa.workManagement.mapper.PaParamUploadMapper;
import com.ait.pa.workManagement.service.PaParamUploadService;
import com.ait.util.excel.ExcelUploadUtil;
import org.apache.poi.ss.usermodel.BorderStyle;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.DataFormatter;
import org.apache.poi.ss.usermodel.DataValidation;
import org.apache.poi.ss.usermodel.DataValidationConstraint;
import org.apache.poi.ss.usermodel.DataValidationHelper;
import org.apache.poi.ss.usermodel.FillPatternType;
import org.apache.poi.ss.usermodel.FormulaEvaluator;
import org.apache.poi.ss.usermodel.IndexedColors;
import org.apache.poi.ss.usermodel.Name;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.util.CellRangeAddressList;
import org.apache.poi.xssf.usermodel.XSSFCellStyle;
import org.apache.poi.xssf.usermodel.XSSFFont;
import org.apache.poi.xssf.usermodel.XSSFSheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

@Service
public class PaParamUploadServiceImpl implements PaParamUploadService {

    private static final Logger log = LoggerFactory.getLogger(PaParamUploadServiceImpl.class);

    /** Sheet / tên vùng giữ nguyên như file mẫu wage_upload.xls của dự án cũ. */
    private static final String SHEET_TEMPLATE = "Template";
    private static final String SHEET_CODE = "TemplateCode";
    private static final String NAME_PA = "pa";
    /** Số dòng nhập liệu có sẵn công thức VLOOKUP + dropdown (bản cũ có 10 dòng, mở rộng để nhập nhiều). */
    private static final int INPUT_ROWS = 1000;
    /** Dòng dữ liệu đầu tiên (0-based): dòng 1 là header, dòng 2 là dòng ví dụ. */
    private static final int FIRST_INPUT_ROW = 2;

    private static final String[] HEADERS = {
            "Item Select", "Item Code", "Item Name", "Employee No", "Begin Month",
            "End Month(Can be empty)", "numerical", "Remark(Can be empty)"};
    private static final int[] WIDTHS = {32, 12, 28, 14, 14, 22, 14, 30};

    @Autowired
    private PaParamUploadMapper mapper;

    @Override
    @Transactional(readOnly = true)
    public List<PaParamUploadItemDto> getItemList() {
        try {
            List<PaParamUploadItemDto> list = mapper.selectItemList();
            log.info("Lấy danh sách hạng mục import dữ liệu lương: size={}", list.size());
            return list;
        } catch (Exception e) {
            log.error("Lỗi khi lấy danh sách hạng mục import dữ liệu lương: {}", e.getMessage(), e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public XSSFWorkbook buildTemplate(List<String> paramItemNos) {
        try {
            List<PaParamUploadCodeDto> codes = paramItemNos == null || paramItemNos.isEmpty()
                    ? Collections.emptyList()
                    : mapper.selectTemplateCodeList(paramItemNos);
            log.info("Tạo file mẫu import dữ liệu lương: items={}, codes={}", paramItemNos, codes.size());
            return createWorkbook(codes);
        } catch (Exception e) {
            log.error("Lỗi khi tạo file mẫu import dữ liệu lương: {}", e.getMessage(), e);
            throw e;
        }
    }

    private XSSFWorkbook createWorkbook(List<PaParamUploadCodeDto> codes) {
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

        XSSFCellStyle textStyle = wb.createCellStyle();
        textStyle.setDataFormat(wb.createDataFormat().getFormat("@"));

        // ── Sheet TemplateCode: A = mô tả (giá trị dropdown), B = mã (PARAM_NO), C = tên ──
        XSSFSheet codeSheet = wb.createSheet(SHEET_CODE);
        Row codeHeader = codeSheet.createRow(0);
        codeHeader.createCell(0).setCellValue("Pa Item (Code/Name)");
        codeHeader.getCell(0).setCellStyle(headerStyle);
        for (int i = 0; i < codes.size(); i++) {
            PaParamUploadCodeDto c = codes.get(i);
            Row r = codeSheet.createRow(i + 1);
            r.createCell(0).setCellValue(nvl(c.getDescription()));
            r.createCell(1).setCellValue(nvl(c.getCodeNo()));
            r.createCell(2).setCellValue(nvl(c.getCodeName()));
        }
        codeSheet.setColumnWidth(0, 40 * 256);
        codeSheet.setColumnWidth(1, 14 * 256);
        codeSheet.setColumnWidth(2, 40 * 256);
        int lastCodeRow = Math.max(2, codes.size() + 1);

        // ── Sheet Template ──
        XSSFSheet sheet = wb.createSheet(SHEET_TEMPLATE);
        wb.setSheetOrder(SHEET_TEMPLATE, 0);
        wb.setActiveSheet(0);
        Row header = sheet.createRow(0);
        for (int c = 0; c < HEADERS.length; c++) {
            Cell cell = header.createCell(c);
            cell.setCellValue(HEADERS[c]);
            cell.setCellStyle(headerStyle);
            sheet.setColumnWidth(c, WIDTHS[c] * 256);
        }
        // Dòng ví dụ như mẫu cũ (không có hạng mục nên khi import sẽ bị bỏ qua)
        Row example = sheet.createRow(1);
        example.createCell(4).setCellValue("022015");
        example.createCell(5).setCellValue("122015");
        example.createCell(6).setCellValue("1111.11");

        String lookup = SHEET_CODE + "!$A$2:$C$" + lastCodeRow;
        for (int r = FIRST_INPUT_ROW; r < FIRST_INPUT_ROW + INPUT_ROWS; r++) {
            Row row = sheet.createRow(r);
            int excelRow = r + 1;
            row.createCell(1).setCellFormula(
                    "IF(A" + excelRow + "=\"\",\"\",VLOOKUP(A" + excelRow + "," + lookup + ",2,FALSE))");
            row.createCell(2).setCellFormula(
                    "IF(A" + excelRow + "=\"\",\"\",VLOOKUP(A" + excelRow + "," + lookup + ",3,FALSE))");
            for (int c : new int[]{3, 4, 5, 7}) {
                row.createCell(c).setCellStyle(textStyle);
            }
        }
        for (int c : new int[]{3, 4, 5, 7}) {
            sheet.setDefaultColumnStyle(c, textStyle);
        }

        Name name = wb.createName();
        name.setNameName(NAME_PA);
        name.setRefersToFormula(SHEET_CODE + "!$A$2:$A$" + lastCodeRow);

        DataValidationHelper helper = sheet.getDataValidationHelper();
        DataValidationConstraint constraint = helper.createFormulaListConstraint(NAME_PA);
        DataValidation dv = helper.createValidation(constraint,
                new CellRangeAddressList(FIRST_INPUT_ROW, FIRST_INPUT_ROW + INPUT_ROWS - 1, 0, 0));
        dv.setShowErrorBox(true);
        sheet.addValidationData(dv);
        sheet.createFreezePane(0, 1);
        return wb;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void importExcel(MultipartFile file) throws BusinessException {
        List<PaParamUploadTempDto> rows = new ArrayList<>();
        List<String> errors = new ArrayList<>();
        try (XSSFWorkbook wb = ExcelUploadUtil.open(file)) {
            Sheet sheet = wb.getSheet(SHEET_TEMPLATE);
            if (sheet == null) sheet = wb.getSheetAt(0);
            FormulaEvaluator evaluator = wb.getCreationHelper().createFormulaEvaluator();
            DataFormatter formatter = new DataFormatter();
            // Bản cũ đọc từ dòng 2 (bỏ header); dòng ví dụ không có mã hạng mục nên bị loại khi xử lý.
            for (int i = 1; i <= sheet.getLastRowNum(); i++) {
                Row row = sheet.getRow(i);
                if (row == null) continue;
                String itemSelect = text(row, 0, formatter, evaluator);
                String itemCode = text(row, 1, formatter, evaluator);
                String itemName = text(row, 2, formatter, evaluator);
                String empId = text(row, 3, formatter, evaluator);
                String startMonth = month(text(row, 4, formatter, evaluator));
                String endMonth = month(text(row, 5, formatter, evaluator));
                String value = text(row, 6, formatter, evaluator);
                String remark = text(row, 7, formatter, evaluator);

                if (itemSelect.isEmpty() && itemCode.isEmpty()) {
                    // Dòng ví dụ / dòng trống: bỏ qua (giống PARAM_ITEM_NO IS NOT NULL ở bản cũ)
                    if (!empId.isEmpty() && i >= FIRST_INPUT_ROW) {
                        errors.add("Dòng " + (i + 1) + ": thiếu hạng mục (Item Select).");
                    }
                    continue;
                }
                if (itemCode.isEmpty() || empId.isEmpty() || startMonth.isEmpty() || value.isEmpty()) {
                    errors.add("Dòng " + (i + 1) + ": thiếu Item Code / Employee No / Begin Month / numerical.");
                    continue;
                }
                PaParamUploadTempDto dto = new PaParamUploadTempDto();
                dto.setParamItemNo(itemCode);
                dto.setParamItemName(itemName.isEmpty() ? null : itemName);
                dto.setEmpId(empId);
                dto.setStartMonth(startMonth);
                dto.setEndMonth(endMonth.isEmpty() ? null : endMonth);
                dto.setReturnValue(value);
                dto.setRemark(remark.isEmpty() ? null : remark);
                rows.add(dto);
            }
        } catch (IOException e) {
            log.error("Lỗi đọc file import dữ liệu lương: {}", e.getMessage(), e);
            throw new BusinessException("ar.alert.message.excelimport.importfail", "Không đọc được file Excel.", e);
        }

        if (!errors.isEmpty()) {
            log.warn("File import dữ liệu lương thiếu dữ liệu bắt buộc: {}", errors);
            throw new BusinessException("ar.alert.message.excelimport.existnull", String.join("\n", errors));
        }
        if (rows.isEmpty()) {
            throw new BusinessException("ppd.msg.noData", "File không có dòng dữ liệu nào.");
        }
        try {
            mapper.deleteTemp();
            for (PaParamUploadTempDto dto : rows) {
                mapper.insertTemp(dto);
            }
            mapper.callCheckTemp();
            log.info("Import dữ liệu lương vào PA_PARAM_DATA_TEMP: {} dòng", rows.size());
        } catch (Exception e) {
            log.error("Lỗi khi ghi PA_PARAM_DATA_TEMP / kiểm tra dữ liệu: {}", e.getMessage(), e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<PaParamUploadTempDto> getTempList() {
        try {
            return mapper.selectTempList();
        } catch (Exception e) {
            log.error("Lỗi khi lấy kết quả import dữ liệu lương: {}", e.getMessage(), e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public int countTempError() {
        try {
            return mapper.countTempError();
        } catch (Exception e) {
            log.error("Lỗi khi đếm dòng lỗi import dữ liệu lương: {}", e.getMessage(), e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int confirmImport() throws BusinessException {
        try {
            if (mapper.countTempError() > 0) {
                throw new BusinessException("alert.message.Importing_data_contains_error_data.b",
                        "Dữ liệu tải lên có dữ liệu lỗi, xin sửa lại sau đó tải lên!");
            }
            int inserted = mapper.insertParamDataFromTemp();
            if (inserted == 0) {
                throw new BusinessException("alert.message.Importing_data_error_please_again.b",
                        "Tải lên thất bại, xin tải lại!");
            }
            // Xóa temp sau khi ghi để bấm "Xác nhận" lần 2 không ghi trùng (bản cũ không xóa).
            mapper.deleteTemp();
            log.info("Xác nhận import dữ liệu lương: {} dòng vào PA_PARAM_DATA", inserted);
            return inserted;
        } catch (BusinessException e) {
            log.warn("Xác nhận import dữ liệu lương bị từ chối: {}", e.getMessage());
            throw e;
        } catch (Exception e) {
            log.error("Lỗi khi xác nhận import dữ liệu lương: {}", e.getMessage(), e);
            throw e;
        }
    }

    private static String text(Row row, int col, DataFormatter formatter, FormulaEvaluator evaluator) {
        Cell cell = row.getCell(col);
        if (cell == null) return "";
        try {
            return formatter.formatCellValue(cell, evaluator).trim();
        } catch (RuntimeException e) {
            // Công thức không tính được (vd. file lưu từ phần mềm khác) -> lấy giá trị đã cache
            return formatter.formatCellValue(cell).trim();
        }
    }

    /** Tháng MMYYYY; ô số mất số 0 đầu (vd. 22015) thì bù lại; nhận thêm MM/YYYY. */
    private static String month(String v) {
        if (v.isEmpty()) return v;
        String s = v.replace("/", "").replace("-", "");
        return s.length() == 5 && s.chars().allMatch(Character::isDigit) ? "0" + s : s;
    }

    private static String nvl(String s) {
        return s == null ? "" : s;
    }
}
