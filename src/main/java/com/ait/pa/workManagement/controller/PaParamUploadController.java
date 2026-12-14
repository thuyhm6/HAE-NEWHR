package com.ait.pa.workManagement.controller;

import com.ait.exception.BusinessException;
import com.ait.pa.workManagement.dto.PaParamUploadItemDto;
import com.ait.pa.workManagement.service.PaParamUploadService;
import com.ait.util.AngularIndexService;
import com.ait.util.excel.ExcelUploadUtil;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseBody;
import org.springframework.web.multipart.MultipartFile;

import javax.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Import dữ liệu lương theo nhiều hạng mục (/pa/workManagement/viewPaParamDownloud) - port từ
 * viewPaParamCtroller#viewPaParamDownloud / #viewPaParamUploudList / #setPaParam,
 * ExcelExportCtroller#downloadPaExcelTemplate và ExcelImportCtroller#importPARAMTemp dự án cũ.
 * Trang kết quả viewPaParamUploudList bản cũ được gộp thành modal kết quả trên cùng trang Angular.
 */
@Controller
@RequestMapping("/pa/workManagement")
public class PaParamUploadController {

    private static final Logger log = LoggerFactory.getLogger(PaParamUploadController.class);
    private static final String TEMPLATE_FILE_NAME = "wage_upload.xlsx";

    @Autowired
    private PaParamUploadService service;

    @Autowired
    private AngularIndexService angularIndexService;

    @GetMapping("/viewPaParamDownloud")
    public String viewPaParamDownloud(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/api/paParamUpload/itemList")
    @ResponseBody
    public ResponseEntity<List<PaParamUploadItemDto>> getItemList() {
        return ResponseEntity.ok(service.getItemList());
    }

    /** Tải file mẫu cho các hạng mục đã tick (PARAM_ITEM_NO) - POST vì danh sách có thể dài. */
    @PostMapping("/api/paParamUpload/downloadTemplate")
    public void downloadTemplate(@RequestBody(required = false) List<String> paramItemNos,
                                 HttpServletResponse response) throws IOException {
        try (XSSFWorkbook wb = service.buildTemplate(paramItemNos)) {
            response.setContentType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
            response.setHeader("Content-Disposition", "attachment; filename=\"" + TEMPLATE_FILE_NAME + "\"");
            wb.write(response.getOutputStream());
        } catch (IOException e) {
            log.error("Lỗi khi tải file mẫu import dữ liệu lương", e);
            throw e;
        }
    }

    @PostMapping("/api/paParamUpload/import")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> importExcel(@RequestParam("file") MultipartFile file) {
        Map<String, Object> result = new HashMap<>();
        String invalid = ExcelUploadUtil.validate(file);
        if (invalid != null) {
            result.put("success", false);
            result.put("message", invalid);
            return ResponseEntity.badRequest().body(result);
        }
        try {
            service.importExcel(file);
            result.put("success", true);
            result.put("errorCount", service.countTempError());
        } catch (BusinessException e) {
            result.put("success", false);
            result.put("messageKey", e.getErrorCode());
            result.put("message", e.getUserMessage());
        } catch (Exception e) {
            log.error("Lỗi khi import dữ liệu lương file={}", file.getOriginalFilename(), e);
            result.put("success", false);
            result.put("messageKey", "ar.alert.message.excelimport.importfail");
            result.put("message", e.getMessage());
        }
        return ResponseEntity.ok(result);
    }

    /** Kết quả import (viewPaParamUploudList bản cũ): danh sách dòng temp + số dòng lỗi. */
    @GetMapping("/api/paParamUpload/result")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> getResult() {
        Map<String, Object> result = new HashMap<>();
        result.put("rows", service.getTempList());
        result.put("errorCount", service.countTempError());
        return ResponseEntity.ok(result);
    }

    /** Xác nhận tải lên (setPaParam bản cũ). */
    @PostMapping("/api/paParamUpload/confirm")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> confirm() {
        Map<String, Object> result = new HashMap<>();
        try {
            result.put("inserted", service.confirmImport());
            result.put("success", true);
            result.put("messageKey", "ar.alert.message.excelimport.importsuccess");
        } catch (BusinessException e) {
            result.put("success", false);
            result.put("messageKey", e.getErrorCode());
            result.put("message", e.getUserMessage());
        } catch (Exception e) {
            log.error("Lỗi khi xác nhận import dữ liệu lương", e);
            result.put("success", false);
            result.put("messageKey", "ar.alert.message.excelimport.importfail");
            result.put("message", e.getMessage());
        }
        return ResponseEntity.ok(result);
    }
}
