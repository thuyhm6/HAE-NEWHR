package com.ait.disc.autoExcel.service.impl;

import com.ait.disc.autoExcel.dto.SqlMasterDetailDto;
import com.ait.disc.autoExcel.mapper.ParamBySqlMapper;
import com.ait.disc.autoExcel.mapper.SqlMasterMapper;
import com.ait.disc.autoExcel.model.ParamBySql;
import com.ait.disc.autoExcel.model.SqlMaster;
import com.ait.disc.autoExcel.service.SqlMasterService;

import com.ait.util.excel.ExcelTemplateEngine;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.FillPatternType;
import org.apache.poi.ss.usermodel.IndexedColors;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.xssf.streaming.SXSSFSheet;
import org.apache.poi.xssf.streaming.SXSSFWorkbook;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.ResultSetMetaData;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class SqlMasterServiceImpl implements SqlMasterService {
    private static final Logger log = LoggerFactory.getLogger(SqlMasterServiceImpl.class);
    private static final DateTimeFormatter INPUT_DATE_FORMAT = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    /** Độ rộng cột cố định (đơn vị 1/256 ký tự) cho file xuất mặc định. */
    private static final int DEFAULT_COLUMN_WIDTH = 20 * 256;
    /** Điều kiện phòng ban trong SQL_STMT: "cột = :DEPTNO" / "cột IN (:DEPT_NO)" / "cột = :seach_DEPTNO"... */
    private static final Pattern DEPT_CONDITION = Pattern.compile(
            "([A-Za-z_][\\w.]*)\\s*(?:=\\s*:(\\w*DEPT_?NO\\w*)|IN\\s*\\(\\s*:(\\w*DEPT_?NO\\w*)\\s*\\))",
            Pattern.CASE_INSENSITIVE);

    @Autowired
    private ExcelTemplateEngine templateEngine;

    @Autowired
    private SqlMasterMapper sqlMasterMapper;

    @Autowired
    private ParamBySqlMapper paramBySqlMapper;

    @Autowired
    private NamedParameterJdbcTemplate namedParameterJdbcTemplate;

    @Override
    public List<SqlMaster> findAll(String keyword, String pgmNm) {
        log.info("Tim danh sach truy van SQL, keyword={}, pgmNm={}", keyword, pgmNm);
        return sqlMasterMapper.findAll(keyword, pgmNm);
    }

    @Override
    public SqlMasterDetailDto getDetail(String sqlSeq) {
        log.info("Lay chi tiet truy van SQL, sqlSeq={}", sqlSeq);
        SqlMaster master = sqlMasterMapper.findBySqlSeq(sqlSeq);
        if (master == null) {
            return null;
        }
        SqlMasterDetailDto dto = new SqlMasterDetailDto();
        dto.setSqlSeq(master.getSqlSeq());
        dto.setPgmNm(master.getPgmNm());
        dto.setSqlNm(master.getSqlNm());
        dto.setSqlStmt(master.getSqlStmt());
        dto.setSqlFromStmt(master.getSqlFromStmt());
        dto.setSqlOrderById(master.getSqlOrderById());
        dto.setSqlDesc(master.getSqlDesc());
        dto.setSqlStat(master.getSqlStat());
        dto.setRgstDtime(master.getRgstDtime());
        dto.setUpdtDtime(master.getUpdtDtime());
        dto.setUpdtUser(master.getUpdtUser());
        dto.setUseYn(master.getUseYn());
        dto.setIsSpecial(master.getIsSpecial());
        dto.setParams(paramBySqlMapper.findBySqlSeq(sqlSeq));
        return dto;
    }

    @Override
    @Transactional
    public String save(SqlMasterDetailDto dto) {
        validateSelectStatement(dto.getSqlStmt());

        String sqlSeq = dto.getSqlSeq();
        boolean isNew = (sqlSeq == null || sqlSeq.isEmpty());

        try {
            if (isNew) {
                sqlSeq = sqlMasterMapper.getNextSqlSeq();
            }

            SqlMaster master = new SqlMaster();
            master.setSqlSeq(sqlSeq);
            master.setPgmNm(dto.getPgmNm());
            master.setSqlNm(dto.getSqlNm());
            master.setSqlStmt(dto.getSqlStmt());
            master.setSqlFromStmt(dto.getSqlFromStmt());
            master.setSqlOrderById(dto.getSqlOrderById());
            master.setSqlDesc(dto.getSqlDesc());
            master.setSqlStat(dto.getSqlStat());
            master.setUseYn((dto.getUseYn() == null || dto.getUseYn().isEmpty()) ? "Y" : dto.getUseYn());
            master.setIsSpecial(dto.getIsSpecial());

            if (isNew) {
                sqlMasterMapper.insert(master);
                log.info("Da them moi truy van SQL, sqlSeq={}", sqlSeq);
            } else {
                sqlMasterMapper.update(master);
                log.info("Da cap nhat truy van SQL, sqlSeq={}", sqlSeq);
            }

            // Ghi đè toàn bộ tham số theo danh sách hiện tại (đơn giản, tránh diff phức tạp không cần thiết)
            paramBySqlMapper.deleteBySqlSeq(sqlSeq);
            List<ParamBySql> params = dto.getParams();
            if (params != null) {
                int order = 1;
                for (ParamBySql p : params) {
                    if (p.getParam() == null || p.getParam().trim().isEmpty()) {
                        continue;
                    }
                    p.setSqlSeq(sqlSeq);
                    p.setSqlParamNo(String.valueOf(order));
                    p.setSortCd(String.valueOf(order));
                    if (p.getUseYn() == null || p.getUseYn().isEmpty()) {
                        p.setUseYn("Y");
                    }
                    paramBySqlMapper.insert(p);
                    order++;
                }
            }
            return sqlSeq;
        } catch (IllegalArgumentException e) {
            throw e;
        } catch (Exception e) {
            log.error("Loi khi luu truy van SQL, sqlSeq={}", sqlSeq, e);
            throw new RuntimeException("Loi he thong khi luu truy van SQL.", e);
        }
    }

    @Override
    @Transactional
    public void delete(String sqlSeq) {
        try {
            paramBySqlMapper.deleteBySqlSeq(sqlSeq);
            sqlMasterMapper.deleteBySqlSeq(sqlSeq);
            log.info("Da xoa truy van SQL, sqlSeq={}", sqlSeq);
        } catch (Exception e) {
            log.error("Loi khi xoa truy van SQL, sqlSeq={}", sqlSeq, e);
            throw new RuntimeException("Loi he thong khi xoa truy van SQL.", e);
        }
    }

    @Override
    public byte[] exportExcel(String sqlSeq, Map<String, String> paramValues) {
        SqlMaster master = sqlMasterMapper.findBySqlSeq(sqlSeq);
        if (master == null || master.getSqlStmt() == null || master.getSqlStmt().trim().isEmpty()) {
            throw new IllegalArgumentException("Khong tim thay cau lenh SQL de xuat Excel.");
        }
        validateSelectStatement(master.getSqlStmt());

        List<ParamBySql> paramDefs = paramBySqlMapper.findBySqlSeq(sqlSeq);
        MapSqlParameterSource paramSource = new MapSqlParameterSource();
        for (ParamBySql def : paramDefs) {
            if (!"Y".equalsIgnoreCase(def.getUseYn())) {
                continue;
            }
            String raw = (paramValues != null && paramValues.get(def.getParam()) != null && !paramValues.get(def.getParam()).isEmpty())
                    ? paramValues.get(def.getParam())
                    : def.getDefaultVal();
            paramSource.addValue(def.getParam(), convertParamValue(raw, def.getSqlParamTp()));
        }

        // Báo cáo đặc biệt (IS_SPECIAL = 'Y') có file mẫu riêng templates/report/<SQL_SEQ>.xlsx
        // (port từ RetrieveMasterListCtroller#runForSqlWrite - dự án cũ dùng jXLS + <SQL_SEQ>.xls).
        if ("Y".equalsIgnoreCase(master.getIsSpecial())) {
            if (templateEngine.exists(sqlSeq)) {
                return exportByTemplate(master, paramSource, paramValues);
            }
            log.warn("Truy van SQL {} danh dau IS_SPECIAL=Y nhung khong co file mau {}{}.xlsx, xuat dang mac dinh.",
                    sqlSeq, ExcelTemplateEngine.TEMPLATE_DIR, sqlSeq);
        }

        // Xuất mặc định (tương đương mẫu exl_autoExcel: 1 dòng tiêu đề + dữ liệu) - dùng SXSSF để chịu được dữ liệu lớn
        SXSSFWorkbook wb = new SXSSFWorkbook(500);
        try {
            SXSSFSheet sheet = wb.createSheet(sanitizeSheetName(master.getSqlNm()));

            CellStyle headerStyle = wb.createCellStyle();
            headerStyle.setFillForegroundColor(IndexedColors.LIGHT_CORNFLOWER_BLUE.getIndex());
            headerStyle.setFillPattern(FillPatternType.SOLID_FOREGROUND);

            int[] rowIdx = {0};

            namedParameterJdbcTemplate.query(expandMultiDept(master.getSqlStmt(), paramSource), paramSource, (ResultSet rs) -> {
                ResultSetMetaData meta = rs.getMetaData();
                int columns = meta.getColumnCount();
                if (rowIdx[0] == 0) {
                    Row headerRow = sheet.createRow(0);
                    for (int c = 1; c <= columns; c++) {
                        Cell cell = headerRow.createCell(c - 1);
                        cell.setCellValue(meta.getColumnLabel(c));
                        cell.setCellStyle(headerStyle);
                        // Server headless: không dùng autoSizeColumn, set độ rộng cố định
                        sheet.setColumnWidth(c - 1, DEFAULT_COLUMN_WIDTH);
                    }
                    rowIdx[0] = 1;
                }
                Row dataRow = sheet.createRow(rowIdx[0]++);
                for (int c = 1; c <= columns; c++) {
                    Object value = rs.getObject(c);
                    dataRow.createCell(c - 1).setCellValue(value != null ? value.toString() : "");
                }
            });

            if (rowIdx[0] == 0) {
                sheet.createRow(0).createCell(0).setCellValue("Khong co du lieu");
            }

            ByteArrayOutputStream bos = new ByteArrayOutputStream();
            wb.write(bos);
            return bos.toByteArray();
        } catch (IllegalArgumentException e) {
            throw e;
        } catch (Exception e) {
            log.error("Loi khi xuat Excel cho truy van SQL, sqlSeq={}", sqlSeq, e);
            throw new RuntimeException("Loi he thong khi xuat Excel.", e);
        } finally {
            wb.dispose();
            try {
                wb.close();
            } catch (Exception ignored) {
                // bỏ qua lỗi đóng workbook
            }
        }
    }

    /**
     * Xuất theo file mẫu templates/report/&lt;SQL_SEQ&gt;.xlsx. Dữ liệu truyền vào mẫu giữ đúng tên biến của dự án cũ
     * (SqlParamSerImpl#writeExcel): ValueList (kết quả truy vấn), NameList (tên cột, '_' → ' '), SQL_NM, SQL_SEQ,
     * searchMap (tham số tìm kiếm) và từng tham số ở cấp gốc (VD ${month}, ${year}).
     */
    private byte[] exportByTemplate(SqlMaster master, MapSqlParameterSource paramSource, Map<String, String> paramValues) {
        String sqlSeq = master.getSqlSeq();
        try {
            List<Map<String, Object>> rows = namedParameterJdbcTemplate.queryForList(expandMultiDept(master.getSqlStmt(), paramSource), paramSource);
            List<String> nameList = new ArrayList<>();
            if (!rows.isEmpty()) {
                for (String key : rows.get(0).keySet()) {
                    nameList.add(key.replace("_", " "));
                }
            }
            Map<String, Object> searchMap = new LinkedHashMap<>();
            for (String name : paramSource.getParameterNames()) {
                searchMap.put(name, paramSource.getValue(name));
            }
            if (paramValues != null) {
                for (Map.Entry<String, String> e : paramValues.entrySet()) {
                    searchMap.putIfAbsent(e.getKey(), e.getValue());
                }
            }

            Map<String, Object> data = new HashMap<>(searchMap);
            data.put("searchMap", searchMap);
            data.put("ValueList", rows);
            data.put("NameList", nameList);
            data.put("SQL_NM", master.getSqlNm());
            data.put("SQL_SEQ", sqlSeq);
            log.info("Xuat Excel theo file mau, sqlSeq={}, so dong={}", sqlSeq, rows.size());
            return templateEngine.renderToBytes(sqlSeq, data);
        } catch (Exception e) {
            log.error("Loi khi xuat Excel theo file mau, sqlSeq={}", sqlSeq, e);
            throw new RuntimeException("Loi he thong khi xuat Excel theo file mau.", e);
        }
    }

    /**
     * Ô chọn bộ phận nay tick được nhiều nên tham số phòng ban có thể là chuỗi "a,b,c", trong khi SQL lưu ở
     * SYS_SQL_MASTER viết cho 1 phòng ban (cột = :DEPTNO). Khi giá trị có nhiều phòng ban thì đổi điều kiện đó
     * thành so khớp danh sách; giá trị 1 phòng ban giữ nguyên câu SQL.
     */
    static String expandMultiDept(String sql, MapSqlParameterSource params) {
        Matcher m = DEPT_CONDITION.matcher(sql);
        StringBuffer sb = new StringBuffer();
        while (m.find()) {
            String name = m.group(2) != null ? m.group(2) : m.group(3);
            Object value = params.hasValue(name) ? params.getValue(name) : null;
            String replacement = value instanceof String && ((String) value).indexOf(',') >= 0
                    ? "INSTR(',' || :" + name + " || ',', ',' || " + m.group(1) + " || ',') > 0"
                    : m.group();
            m.appendReplacement(sb, Matcher.quoteReplacement(replacement));
        }
        return m.appendTail(sb).toString();
    }

    private Object convertParamValue(String raw, String type) {
        if (raw == null || raw.isEmpty()) {
            return null;
        }
        if (type == null) {
            return raw;
        }
        try {
            switch (type.toUpperCase()) {
                case "NUMBER":
                    return new BigDecimal(raw);
                case "DATE":
                    return java.sql.Date.valueOf(LocalDate.parse(raw, INPUT_DATE_FORMAT));
                default:
                    return raw;
            }
        } catch (Exception e) {
            log.warn("Khong the chuyen doi gia tri tham so '{}' theo kieu {}, giu nguyen chuoi.", raw, type);
            return raw;
        }
    }

    /** Chỉ cho phép câu lệnh SELECT/WITH để tránh rủi ro DML nguy hiểm qua tính năng xuất Excel. */
    private void validateSelectStatement(String sql) {
        if (sql == null || sql.trim().isEmpty()) {
            throw new IllegalArgumentException("Cau lenh SQL khong duoc de trong.");
        }
        String trimmed = sql.trim().toUpperCase();
        if (!(trimmed.startsWith("SELECT") || trimmed.startsWith("WITH"))) {
            throw new IllegalArgumentException("Chi chap nhan cau lenh SELECT/WITH de dam bao an toan du lieu.");
        }
    }

    private String sanitizeSheetName(String name) {
        if (name == null || name.trim().isEmpty()) {
            return "Data";
        }
        String s = name.replaceAll("[\\\\/*?\\[\\]:]", " ").trim();
        if (s.isEmpty()) {
            return "Data";
        }
        return s.length() > 31 ? s.substring(0, 31) : s;
    }
}
