package com.ait.ar.report.controller;

import com.ait.ar.report.service.ArReportService;
import com.ait.exception.ValidationException;
import com.ait.util.AngularIndexService;
import com.ait.util.CollectionUtil;
import org.apache.poi.ss.usermodel.Workbook;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseBody;

import javax.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.io.OutputStream;

/**
 * Trung tâm báo cáo (/report/ar/viewArReportsList) - port từ ArReportCtroller.viewArReportsList
 * (Hanwha_HAE). Bên trái là cây loại báo cáo theo menuNo, bên phải mở báo cáo tương ứng (URL_JSP
 * trong REPORT_CENTER) - phần mở báo cáo do frontend xử lý.
 */
@Controller
public class ArReportController {

    private static final Logger log = LoggerFactory.getLogger(ArReportController.class);

    @Autowired
    private ArReportService arReportService;

    @Autowired
    private AngularIndexService angularIndexService;

    @GetMapping("/report/ar/viewArReportsList")
    public String viewArReportsList(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/report/api/arReports/menu")
    @ResponseBody
    public ResponseEntity<?> getMenu(@RequestParam(required = false) String menuNo) {
        try {
            return ResponseEntity.ok(arReportService.findMenu(menuNo));
        } catch (Exception e) {
            log.error("Lỗi khi lấy cây loại báo cáo menuNo={}: {}", menuNo, e.getMessage(), e);
            return ResponseEntity.internalServerError().body(CollectionUtil.mapOf("error", e.getMessage()));
        }
    }

    /**
     * Bảng chấm công (Excel) theo phòng ban - port từ ArReportCtroller.viewArDeptShiftList (Hanwha_HAE),
     * mở trong khung bên phải của trung tâm báo cáo (URL_JSP trong REPORT_CENTER).
     */
    @GetMapping("/report/ar/viewArDeptShiftList")
    public String viewArDeptShiftList(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    /**
     * Xuất Excel (.xlsx) bảng chấm công theo phòng ban - port từ ArReportCtroller.getArDeptShiftListTranserExcel
     * (bản gốc xuất HTML đuôi .xls).
     *
     * @param arMonth tháng dạng yyyyMM
     * @param deptNos danh sách phòng ban "a,b,c"
     */
    @GetMapping("/report/api/arReports/deptShift/export")
    public void exportDeptShift(@RequestParam(required = false) String arMonth,
            @RequestParam(required = false) String deptNos, HttpServletResponse response) throws IOException {
        try (Workbook workbook = arReportService.buildDeptShiftWorkbook(arMonth, deptNos)) {
            response.setContentType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
            response.setHeader("Content-Disposition", "attachment; filename=\"DeptShift_" + arMonth + ".xlsx\"");
            OutputStream out = response.getOutputStream();
            workbook.write(out);
            out.flush();
        } catch (ValidationException e) {
            log.warn("Xuất bảng chấm công (Excel) không hợp lệ: {}", e.getUserMessage());
            response.sendError(HttpServletResponse.SC_BAD_REQUEST, e.getUserMessage());
        } catch (Exception e) {
            log.error("Lỗi xuất bảng chấm công (Excel) arMonth={}, deptNos={}", arMonth, deptNos, e);
            response.sendError(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
        }
    }
}
