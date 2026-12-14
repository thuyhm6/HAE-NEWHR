package com.ait.ar.attendanceSettings.controller;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import javax.validation.Valid;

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
import org.springframework.web.multipart.MultipartFile;

import com.ait.ar.attendanceSettings.dto.ArCalendarFileDto;
import com.ait.ar.attendanceSettings.dto.ArCompanyCalendarBatchRequest;
import com.ait.ar.attendanceSettings.dto.ArCompanyCalendarDayDto;
import com.ait.ar.attendanceSettings.dto.ArCompanyCalendarUpdateRequest;
import com.ait.ar.attendanceSettings.dto.ArShiftSettingDto;
import com.ait.ar.attendanceSettings.dto.ArStatutoryHolidayDto;
import com.ait.ar.attendanceSettings.dto.ArStatutoryHolidaySaveRequest;
import com.ait.ar.attendanceSettings.service.ArCalendarSettingService;
import com.ait.exception.BaseException;

/**
 * API màn Ngày lễ pháp định (viewStatutoryHolidays) và Lịch công ty (viewCompanyCalendar) - view ở
 * ArCalenderController. Port từ CycleCtroller#viewStatutoryHolidaysList và CompanyCalendarCtroller (dự án cũ).
 */
@Controller
@RequestMapping("/ar/attendanceSettings")
public class ArCalendarSettingController {

    private static final Logger log = LoggerFactory.getLogger(ArCalendarSettingController.class);

    @Autowired
    private ArCalendarSettingService service;

    // ===================== Ngày lễ pháp định =====================

    @GetMapping("/api/statutoryHoliday/list")
    @ResponseBody
    public ResponseEntity<List<ArStatutoryHolidayDto>> getHolidays(@RequestParam(required = false) String year) {
        return ResponseEntity.ok(service.getStatutoryHolidays(year));
    }

    @GetMapping("/api/statutoryHoliday/detail")
    @ResponseBody
    public ResponseEntity<ArStatutoryHolidayDto> getHoliday(@RequestParam String ddate) {
        ArStatutoryHolidayDto dto = service.getStatutoryHoliday(ddate);
        return dto == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(dto);
    }

    @GetMapping("/api/statutoryHoliday/restShifts")
    @ResponseBody
    public ResponseEntity<List<ArShiftSettingDto>> getRestShifts() {
        return ResponseEntity.ok(service.getRestShifts());
    }

    @PostMapping("/api/statutoryHoliday/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> saveHoliday(@Valid @RequestBody ArStatutoryHolidaySaveRequest request) {
        Map<String, Object> result = new HashMap<>();
        boolean edit = request.isEdit();
        try {
            boolean ok = service.saveStatutoryHoliday(request);
            result.put("success", ok);
            if (ok) {
                result.put("messageKey", edit ? "alert.message.update_success" : "alert.message.add_success");
            } else {
                // UPDATE không trúng dòng nào: ngày chưa được tạo trong Lịch công ty.
                result.put("messageKey", "ar.viewStatutoryHolidays.msg.noCalendar");
                result.put("message", "Ngày này chưa có trong Lịch công ty!");
            }
        } catch (Exception e) {
            log.error("Failed to save statutory holiday ddate={}", request.getDdate(), e);
            result.put("success", false);
            result.put("messageKey", edit ? "alert.message.update_fail" : "alert.message.add_fail");
        }
        return ResponseEntity.ok(result);
    }

    @PostMapping("/api/statutoryHoliday/delete")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> deleteHoliday(@RequestParam String ddate) {
        Map<String, Object> result = new HashMap<>();
        try {
            boolean ok = service.deleteStatutoryHoliday(ddate);
            result.put("success", ok);
            result.put("messageKey", ok ? "alert.message.delete_success" : "alert.message.delete_fail");
        } catch (Exception e) {
            log.error("Failed to delete statutory holiday ddate={}", ddate, e);
            result.put("success", false);
            result.put("messageKey", "alert.message.delete_fail");
        }
        return ResponseEntity.ok(result);
    }

    // ===================== Lịch công ty =====================

    @GetMapping("/api/companyCalendar/month")
    @ResponseBody
    public ResponseEntity<List<ArCompanyCalendarDayDto>> getMonth(
            @RequestParam(required = false, defaultValue = "0") int year,
            @RequestParam(required = false, defaultValue = "0") int month) {
        return ResponseEntity.ok(service.getCompanyCalendarMonth(year, month));
    }

    @GetMapping("/api/companyCalendar/shifts")
    @ResponseBody
    public ResponseEntity<List<ArShiftSettingDto>> getShifts() {
        return ResponseEntity.ok(service.getShiftOptions());
    }

    @PostMapping("/api/companyCalendar/add")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> addCalendar(@Valid @RequestBody ArCompanyCalendarBatchRequest request) {
        Map<String, Object> result = new HashMap<>();
        try {
            service.addCompanyCalendar(request);
            result.put("success", true);
            result.put("messageKey", "alert.message.add_success");
        } catch (BaseException e) {
            result.put("success", false);
            result.put("messageKey", e.getErrorCode());
            result.put("message", e.getUserMessage());
        } catch (Exception e) {
            log.error("Failed to add company calendar from={} to={}", request.getFromDate(), request.getToDate(), e);
            result.put("success", false);
            result.put("messageKey", "alert.message.add_fail");
        }
        return ResponseEntity.ok(result);
    }

    @PostMapping("/api/companyCalendar/update")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> updateCalendar(
            @Valid @RequestBody ArCompanyCalendarUpdateRequest request) {
        Map<String, Object> result = new HashMap<>();
        try {
            int count = service.updateCompanyCalendar(request);
            result.put("success", count > 0);
            result.put("messageKey", count > 0 ? "alert.message.update_success" : "alert.message.update_fail");
        } catch (Exception e) {
            log.error("Failed to update company calendar dates={}", request.getDates(), e);
            result.put("success", false);
            result.put("messageKey", "alert.message.update_fail");
        }
        return ResponseEntity.ok(result);
    }

    @GetMapping("/api/companyCalendar/files")
    @ResponseBody
    public ResponseEntity<List<ArCalendarFileDto>> getFiles() {
        return ResponseEntity.ok(service.getCalendarFiles());
    }

    @PostMapping("/api/companyCalendar/files/upload")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> uploadFile(@RequestParam("file") MultipartFile file) {
        Map<String, Object> result = new HashMap<>();
        try {
            service.uploadCalendarFile(file);
            result.put("success", true);
            result.put("messageKey", "alert.message.add_success");
        } catch (BaseException e) {
            result.put("success", false);
            result.put("messageKey", e.getErrorCode());
            result.put("message", e.getUserMessage());
        } catch (Exception e) {
            log.error("Failed to upload company calendar file", e);
            result.put("success", false);
            result.put("messageKey", "alert.message.add_fail");
        }
        return ResponseEntity.ok(result);
    }

    @PostMapping("/api/companyCalendar/files/delete")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> deleteFiles(@RequestBody List<String> fileNos) {
        Map<String, Object> result = new HashMap<>();
        try {
            service.deleteCalendarFiles(fileNos);
            result.put("success", true);
            result.put("messageKey", "alert.message.delete_success");
        } catch (Exception e) {
            log.error("Failed to delete company calendar files {}", fileNos, e);
            result.put("success", false);
            result.put("messageKey", "alert.message.delete_fail");
        }
        return ResponseEntity.ok(result);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    @ResponseBody
    public ResponseEntity<Map<String, Object>> handleValidationException(MethodArgumentNotValidException e) {
        log.warn("Validation failed: {}", e.getMessage());
        Map<String, Object> response = new HashMap<>();
        response.put("success", false);
        // Ưu tiên message là key i18n (có dấu chấm) khai báo trên annotation.
        String key = e.getBindingResult().getFieldErrors().stream()
                .map(err -> err.getDefaultMessage())
                .filter(m -> m != null && m.contains(".") && !m.contains(" "))
                .findFirst().orElse("alert.message.add_fail");
        response.put("messageKey", key);
        response.put("message", e.getBindingResult().getFieldErrors().stream()
                .map(err -> err.getField() + ": " + err.getDefaultMessage())
                .reduce((a, b) -> a + "; " + b).orElse(""));
        return ResponseEntity.ok(response);
    }
}
