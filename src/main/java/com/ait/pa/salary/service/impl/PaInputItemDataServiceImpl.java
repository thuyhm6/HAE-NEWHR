package com.ait.pa.salary.service.impl;

import com.ait.exception.BusinessException;
import com.ait.pa.salary.dto.PaInputItemDataDto;
import com.ait.pa.salary.dto.PaParamDataTempDto;
import com.ait.pa.salary.dto.PaParamDistinctOptionDto;
import com.ait.pa.salary.mapper.PaInputItemDataMapper;
import com.ait.pa.salary.service.PaInputItemDataService;
import com.ait.sy.sys.dto.DataTablesResponse;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellType;
import org.apache.poi.ss.usermodel.DataFormatter;
import org.apache.poi.ss.usermodel.DateUtil;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.ss.usermodel.WorkbookFactory;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.text.SimpleDateFormat;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.time.format.ResolverStyle;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class PaInputItemDataServiceImpl implements PaInputItemDataService {

    private static final Logger log = LoggerFactory.getLogger(PaInputItemDataServiceImpl.class);

    /** DISTINCT_FIELD của hạng mục nhập theo nhân viên (PA_PARAM_DATA); khác giá trị này dùng PA_PARAM_DATA_OTHER. */
    private static final String DISTINCT_PERSON = "PERSON_ID";

    /** Định dạng ngày hiệu lực trao đổi với frontend / mapper (START_DATE, END_DATE). */
    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("dd/MM/uuuu").withResolverStyle(ResolverStyle.STRICT);
    private static final DateTimeFormatter DATE_INPUT_FMT = DateTimeFormatter.ofPattern("d/M/uuuu").withResolverStyle(ResolverStyle.STRICT);
    private static final DateTimeFormatter DATE_ISO_FMT = DateTimeFormatter.ofPattern("uuuu-M-d").withResolverStyle(ResolverStyle.STRICT);

    @Autowired
    private PaInputItemDataMapper mapper;

    /**
     * Đọc ngày hiệu lực: dd/MM/yyyy, yyyy-MM-dd hoặc tháng MMYYYY (định dạng cũ -
     * ngày bắt đầu = ngày 01, ngày kết thúc = ngày cuối tháng). Trống trả null; sai định dạng ném RuntimeException.
     */
    static LocalDate parseDate(String text, boolean isEnd) {
        if (text == null || text.trim().isEmpty()) return null;
        String v = text.trim();
        if (v.matches("\\d{6}")) {
            YearMonth ym = YearMonth.of(Integer.parseInt(v.substring(2)), Integer.parseInt(v.substring(0, 2)));
            return isEnd ? ym.atEndOfMonth() : ym.atDay(1);
        }
        return LocalDate.parse(v, v.contains("-") ? DATE_ISO_FMT : DATE_INPUT_FMT);
    }

    /** Kiểm tra + chuẩn hóa startDate/endDate của dto về dd/MM/yyyy. */
    private void normalizeDates(PaInputItemDataDto dto) throws BusinessException {
        LocalDate start;
        LocalDate end;
        try {
            start = parseDate(dto.getStartDate(), false);
            end = parseDate(dto.getEndDate(), true);
        } catch (RuntimeException e) {
            throw new BusinessException("pa.inputItemData.invalidDate",
                    "Ngày không hợp lệ, vui lòng nhập theo định dạng dd/MM/yyyy!",
                    "startDate=" + dto.getStartDate() + ", endDate=" + dto.getEndDate());
        }
        if (start == null) {
            throw new BusinessException("pa.inputItemData.startDateRequired", "Vui lòng nhập ngày bắt đầu!");
        }
        if (end != null && end.isBefore(start)) {
            throw new BusinessException("pa.inputItemData.endBeforeStart", "Ngày kết thúc không được sớm hơn ngày bắt đầu!");
        }
        dto.setStartDate(start.format(DATE_FMT));
        dto.setEndDate(end == null ? null : end.format(DATE_FMT));
    }

    /**
     * Hạng mục tính bình quân theo ngày (PRORATE) hoặc lấy giá trị mới nhất (LAST) không cho phép
     * 2 bản ghi của cùng đối tượng chồng khoảng ngày - nếu chồng, PA_MONTH_CAL_DATE_P sẽ cộng trùng.
     */
    private boolean isNoOverlapMode(PaInputItemDataDto info) {
        return "PRORATE".equals(info.getCalMode()) || "LAST".equals(info.getCalMode());
    }

    private BusinessException overlapError(Long paramDataNo) {
        return new BusinessException("pa.inputItemData.dateOverlap",
                "Khoảng ngày hiệu lực bị chồng với bản ghi khác của cùng đối tượng!",
                "Overlap paramDataNo=" + paramDataNo);
    }

    @Override
    public List<PaInputItemDataDto> getParamItemList(PaInputItemDataDto dto) {
        try {
            List<PaInputItemDataDto> list = mapper.selectParamItemList(dto);
            log.info("Lấy danh sách hạng mục tiêu chuẩn: count={}", list.size());
            return list;
        } catch (Exception e) {
            log.error("Lỗi khi lấy danh sách hạng mục tiêu chuẩn: {}", e.getMessage(), e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public PaInputItemDataDto getParamItemInfo(String paramNo) {
        try {
            if (paramNo == null || paramNo.trim().isEmpty()) return null;
            return mapper.selectParamItemInfo(paramNo);
        } catch (Exception e) {
            log.error("Lỗi khi lấy thông tin hạng mục paramNo={}: {}", paramNo, e.getMessage(), e);
            throw e;
        }
    }

    /** Lấy DISTINCT_FIELD của hạng mục; không tìm thấy hạng mục thì báo lỗi nghiệp vụ. */
    private PaInputItemDataDto requireItemInfo(String paramNo) {
        PaInputItemDataDto info = getParamItemInfo(paramNo);
        if (info == null) {
            throw new IllegalArgumentException("Không tìm thấy hạng mục paramNo=" + paramNo);
        }
        return info;
    }

    private boolean isPersonItem(PaInputItemDataDto info) {
        return DISTINCT_PERSON.equals(info.getDistinctField());
    }

    @Override
    @Transactional(readOnly = true)
    public DataTablesResponse<PaInputItemDataDto> getPagedParamDataList(PaInputItemDataDto dto) {
        try {
            PaInputItemDataDto info = requireItemInfo(dto.getParamNo());
            // Câu SQL chọn bảng PA_PARAM_DATA / PA_PARAM_DATA_OTHER theo DISTINCT_FIELD (giống dự án cũ).
            dto.setDistinctField(info.getDistinctField());
            dto.setDistinctField2nd(info.getDistinctField2nd());
            long total = mapper.countParamDataList(dto);
            List<PaInputItemDataDto> data = total > 0 ? mapper.selectParamDataListPage(dto) : Collections.emptyList();
            log.info("Phân trang dữ liệu hạng mục: paramNo={}, distinctField={}, total={}",
                    dto.getParamNo(), info.getDistinctField(), total);
            return new DataTablesResponse<>(dto.getDraw(), total, total, data);
        } catch (Exception e) {
            log.error("Lỗi khi phân trang dữ liệu hạng mục paramNo={}: {}", dto.getParamNo(), e.getMessage(), e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Map<String, List<PaParamDistinctOptionDto>> getDistinctOptions(String paramNo) {
        try {
            PaInputItemDataDto info = requireItemInfo(paramNo);
            Map<String, List<PaParamDistinctOptionDto>> result = new LinkedHashMap<>();
            if (isPersonItem(info)) {
                result.put("field1", Collections.emptyList());
                result.put("field2", Collections.emptyList());
                return result;
            }
            // Port từ addPaInputItemDataView() dự án cũ: sinh PA_PARAM_DATA_LIST rồi đọc danh sách.
            mapper.callParamListProc(paramNo);
            result.put("field1", mapper.selectDistinctOptions(info.getDistinctField()));
            String field2 = info.getDistinctField2nd();
            result.put("field2", field2 == null || field2.isEmpty()
                    ? Collections.<PaParamDistinctOptionDto>emptyList()
                    : mapper.selectDistinctOptions(field2));
            log.info("Lấy giá trị phân biệt paramNo={}, field1={}, field2={}",
                    paramNo, result.get("field1").size(), result.get("field2").size());
            return result;
        } catch (Exception e) {
            log.error("Lỗi khi lấy giá trị phân biệt paramNo={}: {}", paramNo, e.getMessage(), e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int batchUpdateParamData(String paramNo, List<PaInputItemDataDto> items) throws BusinessException {
        try {
            PaInputItemDataDto info = requireItemInfo(paramNo);
            boolean person = isPersonItem(info);
            for (PaInputItemDataDto item : items) {
                if (item.getParamDataNo() != null) normalizeDates(item);
            }
            int count = 0;
            for (PaInputItemDataDto item : items) {
                if (item.getParamDataNo() == null) continue;
                if (person) {
                    mapper.updateParamData(item);
                } else {
                    mapper.updateParamDataOther(item);
                }
                count++;
            }
            // Kiểm tra chồng ngày sau khi đã cập nhật tất cả (cho phép dời đồng thời nhiều bản ghi liền kề).
            if (isNoOverlapMode(info)) {
                for (PaInputItemDataDto item : items) {
                    if (item.getParamDataNo() != null && mapper.countOverlapById(person, item.getParamDataNo()) > 0) {
                        throw overlapError(item.getParamDataNo());
                    }
                }
            }
            log.info("Lưu hàng loạt dữ liệu hạng mục paramNo={}, count={}", paramNo, count);
            return count;
        } catch (BusinessException e) {
            log.warn("Không lưu được dữ liệu hạng mục paramNo={}: {}", paramNo, e.getTechnicalMessage());
            throw e;
        } catch (Exception e) {
            log.error("Lỗi khi lưu hàng loạt dữ liệu hạng mục paramNo={}: {}", paramNo, e.getMessage(), e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int batchDeleteParamData(String paramNo, List<Long> paramDataNos) {
        try {
            PaInputItemDataDto info = requireItemInfo(paramNo);
            boolean person = isPersonItem(info);
            int count = 0;
            for (Long id : paramDataNos) {
                if (id == null) continue;
                if (person) {
                    mapper.deleteParamData(id);
                } else {
                    mapper.deleteParamDataOther(id);
                }
                count++;
            }
            log.info("Xóa hàng loạt dữ liệu hạng mục paramNo={}, count={}", paramNo, count);
            return count;
        } catch (Exception e) {
            log.error("Lỗi khi xóa hàng loạt dữ liệu hạng mục paramNo={}: {}", paramNo, e.getMessage(), e);
            throw e;
        }
    }

    @Override
    public PaInputItemDataDto getParamDataOne(Long paramDataNo) {
        try {
            PaInputItemDataDto dto = mapper.selectParamDataOne(paramDataNo);
            log.info("Lấy dữ liệu tiêu chuẩn paramDataNo={}", paramDataNo);
            return dto;
        } catch (Exception e) {
            log.error("Lỗi khi lấy dữ liệu tiêu chuẩn paramDataNo={}: {}", paramDataNo, e.getMessage(), e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void insertParamData(PaInputItemDataDto dto) throws BusinessException {
        try {
            normalizeDates(dto);
            PaInputItemDataDto info = requireItemInfo(dto.getParamNo());
            if (isNoOverlapMode(info)) {
                dto.setDistinctField(info.getDistinctField());
                if (mapper.countOverlapNew(dto) > 0) throw overlapError(null);
            }
            if (isPersonItem(info)) {
                mapper.insertParamData(dto);
            } else {
                mapper.insertParamDataOther(dto);
            }
            log.info("Thêm mới dữ liệu tiêu chuẩn paramNo={}, personId={}", dto.getParamNo(), dto.getPersonId());
        } catch (BusinessException e) {
            log.warn("Không thêm được dữ liệu tiêu chuẩn paramNo={}: {}", dto.getParamNo(), e.getTechnicalMessage());
            throw e;
        } catch (Exception e) {
            log.error("Lỗi khi thêm mới dữ liệu tiêu chuẩn paramNo={}: {}", dto.getParamNo(), e.getMessage(), e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void updateParamData(PaInputItemDataDto dto) throws BusinessException {
        try {
            normalizeDates(dto);
            mapper.updateParamData(dto);
            PaInputItemDataDto saved = mapper.selectParamDataOne(dto.getParamDataNo());
            if (saved != null && isNoOverlapMode(requireItemInfo(saved.getParamNo()))
                    && mapper.countOverlapById(true, dto.getParamDataNo()) > 0) {
                throw overlapError(dto.getParamDataNo());
            }
            log.info("Cập nhật dữ liệu tiêu chuẩn paramDataNo={}", dto.getParamDataNo());
        } catch (BusinessException e) {
            log.warn("Không cập nhật được dữ liệu tiêu chuẩn paramDataNo={}: {}", dto.getParamDataNo(), e.getTechnicalMessage());
            throw e;
        } catch (Exception e) {
            log.error("Lỗi khi cập nhật dữ liệu tiêu chuẩn paramDataNo={}: {}", dto.getParamDataNo(), e.getMessage(), e);
            throw e;
        }
    }

    @Override
    @Transactional
    public void deleteParamData(Long paramDataNo) {
        try {
            mapper.deleteParamData(paramDataNo);
            log.info("Xóa dữ liệu tiêu chuẩn paramDataNo={}", paramDataNo);
        } catch (Exception e) {
            log.error("Lỗi khi xóa dữ liệu tiêu chuẩn paramDataNo={}: {}", paramDataNo, e.getMessage(), e);
            throw e;
        }
    }

    @Override
    @Transactional
    public List<String> importParamDataExcel(String paramNo, MultipartFile file) {
        List<String> errors = new ArrayList<>();
        try {
            Map<String, Object> delParams = new HashMap<>();
            mapper.deleteParamDataTemp(delParams);
            log.info("Đã xóa dữ liệu temp cũ trước khi import, paramNo={}", paramNo);

            try (Workbook wb = WorkbookFactory.create(file.getInputStream())) {
                Sheet sheet = wb.getSheet("Template");
                if (sheet == null) {
                    sheet = wb.getSheetAt(0);
                }
                DataFormatter formatter = new DataFormatter();

                for (int i = 1; i <= sheet.getLastRowNum(); i++) {
                    Row row = sheet.getRow(i);
                    if (row == null) continue;

                    String empId       = getCellText(row.getCell(0), formatter);
                    String localName   = getCellText(row.getCell(1), formatter);
                    // Cột C/D: ngày bắt đầu/kết thúc (dd/MM/yyyy hoặc ô kiểu Date); vẫn nhận MMYYYY của template cũ.
                    String startText   = getCellText(row.getCell(2), formatter);
                    String endText     = getCellText(row.getCell(3), formatter);
                    String returnValue = getCellText(row.getCell(4), formatter);
                    String remark      = getCellText(row.getCell(5), formatter);

                    if (empId.trim().isEmpty() && startText.trim().isEmpty() && returnValue.trim().isEmpty()) continue;

                    if (empId.trim().isEmpty()) {
                        errors.add("Dòng " + (i + 1) + ": Thiếu Mã nhân viên");
                        continue;
                    }
                    if (startText.trim().isEmpty()) {
                        errors.add("Dòng " + (i + 1) + ": Thiếu Ngày bắt đầu");
                        continue;
                    }
                    LocalDate startDate;
                    LocalDate endDate;
                    try {
                        startDate = parseDate(startText, false);
                        endDate = parseDate(endText, true);
                    } catch (RuntimeException ex) {
                        errors.add("Dòng " + (i + 1) + ": Ngày không hợp lệ (dd/MM/yyyy)");
                        continue;
                    }
                    if (endDate != null && endDate.isBefore(startDate)) {
                        errors.add("Dòng " + (i + 1) + ": Ngày kết thúc sớm hơn ngày bắt đầu");
                        continue;
                    }
                    if (returnValue.trim().isEmpty()) {
                        errors.add("Dòng " + (i + 1) + ": Thiếu Giá trị");
                        continue;
                    }

                    Map<String, Object> rowData = new HashMap<>();
                    rowData.put("paramNo",      paramNo);
                    rowData.put("empId",        empId);
                    rowData.put("localName",     localName.trim().isEmpty() ? null : localName);
                    rowData.put("startDate",    startDate.format(DATE_FMT));
                    rowData.put("endDate",      endDate == null ? null : endDate.format(DATE_FMT));
                    rowData.put("returnValue",  returnValue);
                    rowData.put("remark",       remark.trim().isEmpty() ? null : remark);
                    rowData.put("lineId",       (long) i);
                    rowData.put("uploadErrorMsg", null);
                    rowData.put("resultFlag",   "N");

                    try {
                        mapper.insertParamDataTemp(rowData);
                    } catch (Exception ex) {
                        log.error("Lỗi khi insert dòng {} vào PA_PARAM_DATA_TEMP, empId={}: {}", i + 1, empId, ex.getMessage(), ex);
                        errors.add("Dòng " + (i + 1) + ": Lỗi lưu dữ liệu - " + ex.getMessage());
                    }
                }
            }
            log.info("Import Excel PA_PARAM_DATA_TEMP hoàn tất, paramNo={}, errors={}", paramNo, errors.size());
        } catch (IOException e) {
            log.error("Lỗi khi đọc file Excel import PA_PARAM_DATA_TEMP: {}", e.getMessage(), e);
            errors.add("Lỗi đọc file Excel: " + e.getMessage());
        }
        return errors;
    }

    @Override
    public List<PaParamDataTempDto> getParamDataTempList(PaParamDataTempDto dto) {
        try {
            List<PaParamDataTempDto> list = mapper.selectParamDataTempList(dto);
            log.info("Lấy danh sách PA_PARAM_DATA_TEMP, size={}", list.size());
            return list;
        } catch (Exception e) {
            log.error("Lỗi khi lấy danh sách PA_PARAM_DATA_TEMP: {}", e.getMessage(), e);
            throw e;
        }
    }

    @Override
    @Transactional
    public String saveParamDataTemp(String paramNo) {
        try {
            Map<String, Object> params = new HashMap<>();
            // Tham số V_DISTINCT_FIELD của package là DISTINCT_FIELD của hạng mục (POST_GRADE_NO -> PA_PARAM_DATA_OTHER), không phải PARAM_NO.
            PaInputItemDataDto info = paramNo == null || paramNo.trim().isEmpty() ? null : getParamItemInfo(paramNo);
            params.put("distinctField", info != null ? info.getDistinctField() : DISTINCT_PERSON);
            params.put("message", "");
            mapper.callImportParamDataTemp(params);
            String ret = params.get("message") != null ? params.get("message").toString().trim() : "";
            log.info("Gọi PKG_PA_PARAM_IMPORT_DATE.PR_IMPORT_PAPARAM_DATA, paramNo={}, ret={}", paramNo, ret);
            // Package trả 'OK' = thành công, 'NG' = có dòng lỗi (UPLOAD_ERROR_MSG), khác = lỗi SQL.
            if ("OK".equals(ret)) return "";
            if ("NG".equals(ret)) return "Dữ liệu import có dòng lỗi, vui lòng xem cột thông báo lỗi.";
            return ret.isEmpty() ? "Lỗi không xác định khi lưu dữ liệu import." : ret;
        } catch (Exception e) {
            log.error("Lỗi khi gọi stored procedure import PA_PARAM_DATA_TEMP, paramNo={}: {}", paramNo, e.getMessage(), e);
            throw e;
        }
    }

    private String getCellText(Cell cell, DataFormatter formatter) {
        if (cell == null) return "";
        if (cell.getCellType() == CellType.NUMERIC && DateUtil.isCellDateFormatted(cell)) {
            return new SimpleDateFormat("dd/MM/yyyy").format(cell.getDateCellValue());
        }
        String value = formatter.formatCellValue(cell);
        return value == null ? "" : value.trim();
    }
}
