package com.ait.ar.attendanceMintenance.controller;

import com.ait.ar.attendanceMintenance.dto.ArEmpCalendarMonthDto;
import com.ait.ar.attendanceMintenance.dto.ArEmpCalendarSaveRequest;
import com.ait.ar.attendanceMintenance.dto.ArEmpShiftOptionDto;
import com.ait.ar.attendanceMintenance.dto.ArEmpShiftSaveRequest;
import com.ait.ar.attendanceMintenance.dto.ArShiftEmpDto;
import com.ait.ar.attendanceMintenance.service.ArEmpShiftService;
import com.ait.exception.ValidationException;
import com.ait.sy.sys.service.HrAuthenticationService.HrUserInfo;
import com.ait.util.AngularIndexService;
import org.apache.poi.ss.usermodel.Workbook;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseBody;

import javax.servlet.http.HttpServletResponse;
import javax.servlet.http.HttpSession;
import javax.validation.Valid;
import java.io.IOException;
import java.io.OutputStream;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Xếp ca nhân viên (addEmpShiftView) + lịch cá nhân có thể sửa (viewEmpCalendar) của /ar/attendanceMintenance.
 * Port EmpShiftCtroller / EmpCalendarCtroller dự án cũ.
 */
@Controller
@RequestMapping("/ar/attendanceMintenance")
public class ArEmpShiftController {

    private static final Logger log = LoggerFactory.getLogger(ArEmpShiftController.class);

    @Autowired
    private ArEmpShiftService service;

    @Autowired
    private AngularIndexService angularIndexService;

    // ===================== Xếp ca (addEmpShiftView) =====================

    @GetMapping("/addEmpShiftView")
    public String addEmpShiftView(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    /** Danh mục ca + nhóm động cho màn hình xếp ca. */
    @GetMapping("/api/empShift/options")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> getEmpShiftOptions() {
        Map<String, Object> result = new HashMap<>();
        result.put("shifts", service.getShiftList(false));
        result.put("dynamicGroups", service.getDynamicGroupList());
        return ResponseEntity.ok(result);
    }

    /** Popup chọn nhân viên (port viewShiftEmpList). */
    @GetMapping("/api/empShift/employees")
    @ResponseBody
    public ResponseEntity<List<ArShiftEmpDto>> getEmployees(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String deptNo,
            @RequestParam(required = false, defaultValue = "false") boolean includeLeft,
            @RequestParam(required = false) String leftFromDate,
            @RequestParam(required = false) String leftEndDate) {
        return ResponseEntity.ok(service.getEmployeeList(keyword, deptNo, includeLeft, leftFromDate, leftEndDate));
    }

    @PostMapping("/api/empShift/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> saveEmpShift(@Valid @RequestBody ArEmpShiftSaveRequest request) {
        Map<String, Object> result = new HashMap<>();
        try {
            Integer count = service.saveEmpShift(request);
            result.put("success", true);
            result.put("messageKey", "ar.alert.message.addempshift.success");
            result.put("count", count);
        } catch (ValidationException e) {
            log.warn("Xếp ca không hợp lệ: {}", e.getUserMessage());
            result.put("success", false);
            result.put("messageKey", e.getErrorCode());
            result.put("message", e.getUserMessage());
        } catch (Exception e) {
            log.error("Lỗi xếp ca type={}", request.getType(), e);
            result.put("success", false);
            result.put("messageKey", "alert.message.update_fail");
            result.put("message", e.getMessage());
        }
        return ResponseEntity.ok(result);
    }

    /** Xuất Excel lịch xếp ca theo khoảng ngày (dd/MM/yyyy). */
    @GetMapping("/api/empShift/export")
    public void exportEmpShift(@RequestParam String fromDate, @RequestParam String toDate,
            HttpServletResponse response) throws IOException {
        try (Workbook workbook = service.buildShiftExportWorkbook(fromDate, toDate)) {
            response.setContentType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
            response.setHeader("Content-Disposition",
                    "attachment; filename=\"EmpShift_" + LocalDate.now().toString().replace("-", "") + ".xlsx\"");
            OutputStream out = response.getOutputStream();
            workbook.write(out);
            out.flush();
        } catch (ValidationException e) {
            log.warn("Xuất Excel xếp ca không hợp lệ: {}", e.getUserMessage());
            response.sendError(HttpServletResponse.SC_BAD_REQUEST, e.getUserMessage());
        } catch (Exception e) {
            log.error("Lỗi xuất Excel xếp ca from={} to={}", fromDate, toDate, e);
            response.sendError(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
        }
    }

    // ===================== Lịch cá nhân (viewEmpCalendar) =====================

    @GetMapping("/viewEmpCalendar")
    public String viewEmpCalendar(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    /** Ca (sắp theo tên ngắn) + loại ngày cho ô chọn trên lịch. */
    @GetMapping("/api/empCalendar/options")
    @ResponseBody
    public ResponseEntity<Map<String, List<ArEmpShiftOptionDto>>> getEmpCalendarOptions() {
        Map<String, List<ArEmpShiftOptionDto>> result = new HashMap<>();
        result.put("shifts", service.getShiftList(true));
        result.put("dateTypes", service.getDateTypeList());
        return ResponseEntity.ok(result);
    }

    @GetMapping("/api/empCalendar/month")
    @ResponseBody
    public ResponseEntity<ArEmpCalendarMonthDto> getEmpCalendarMonth(
            @RequestParam(required = false) Integer year,
            @RequestParam(required = false) Integer month,
            @RequestParam(required = false) String personId,
            @RequestParam(required = false, defaultValue = "false") boolean noEmp,
            HttpSession session) {
        LocalDate now = LocalDate.now();
        int y = year == null ? now.getYear() : year;
        int m = month == null ? now.getMonthValue() : month;
        return ResponseEntity.ok(service.getEmpCalendar(y, m, personId, noEmp, getLoginPersonId(session)));
    }

    @PostMapping("/api/empCalendar/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> saveEmpCalendar(@Valid @RequestBody ArEmpCalendarSaveRequest request) {
        Map<String, Object> result = new HashMap<>();
        try {
            service.saveEmpCalendar(request);
            result.put("success", true);
            result.put("messageKey", "ar.alert.message.addempshift.success");
        } catch (Exception e) {
            log.error("Lỗi lưu lịch cá nhân", e);
            result.put("success", false);
            result.put("messageKey", "ar.viewempcalender.title.updatefail");
            result.put("message", e.getMessage());
        }
        return ResponseEntity.ok(result);
    }

    private String getLoginPersonId(HttpSession session) {
        Object adminId = session.getAttribute("adminID");
        if (adminId != null) {
            return adminId.toString();
        }
        HrUserInfo user = (HrUserInfo) session.getAttribute("currentHrUser");
        return user == null ? null : user.getPersonId();
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    @ResponseBody
    public ResponseEntity<Map<String, Object>> handleValidationException(MethodArgumentNotValidException e) {
        log.warn("Validation failed: {}", e.getMessage());
        Map<String, Object> response = new HashMap<>();
        response.put("success", false);
        String firstMessage = e.getBindingResult().getFieldErrors().isEmpty() ? null
                : e.getBindingResult().getFieldErrors().get(0).getDefaultMessage();
        // DTO dùng message = i18n key (vd. ar.alert.message.addempshift.*) -> frontend dịch được.
        response.put("messageKey", firstMessage != null && firstMessage.contains(".") ? firstMessage
                : "alert.message.update_fail");
        response.put("message", e.getBindingResult().getFieldErrors().stream()
                .map(err -> err.getField() + ": " + err.getDefaultMessage())
                .reduce((a, b) -> a + "; " + b).orElse(""));
        return ResponseEntity.ok(response);
    }
}
