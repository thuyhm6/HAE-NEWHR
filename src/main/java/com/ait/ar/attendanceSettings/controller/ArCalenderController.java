package com.ait.ar.attendanceSettings.controller;

import com.ait.ar.attendanceSettings.dto.ArCalenderDto;
import com.ait.ar.attendanceSettings.dto.ArEmpCalenderDto;
import com.ait.ar.attendanceSettings.dto.ArCalenderGroupDto;
import com.ait.sy.sys.service.HrAuthenticationService.HrUserInfo;
import com.ait.ar.attendanceSettings.service.ArCalenderService;
import com.ait.util.AngularIndexService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.*;
import javax.servlet.http.HttpServletResponse;
import javax.servlet.http.HttpSession;

import java.io.IOException;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Controller
@RequestMapping("/ar/attendanceSettings")
public class ArCalenderController {
    private static final Logger log = LoggerFactory.getLogger(ArCalenderController.class);

    @Autowired
    private ArCalenderService arCalenderService;

    @Autowired
    private AngularIndexService angularIndexService;

    @GetMapping("/viewStatutoryHolidays")
    public String viewStatutoryHolidays(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/viewCompanyCalendar")
    public String viewCompanyCalendar(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    // ================= CLASS CALENDAR API =================

    @GetMapping("/viewClassCalendar")
    public String viewClassCalendar(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/api/calender/group/month")
    @ResponseBody
    public ResponseEntity<List<ArCalenderGroupDto>> getGroupCalendarMonth(
            @RequestParam(required = false, defaultValue = "0") int year,
            @RequestParam(required = false, defaultValue = "0") int month,
            @RequestParam(required = false) String groupId) {
        if (year == 0) year = LocalDate.now().getYear();
        if (month == 0) month = LocalDate.now().getMonthValue();
        return ResponseEntity.ok(arCalenderService.getGroupCalendarMonth(year, month, groupId));
    }

    @GetMapping("/api/calender/group/detail")
    @ResponseBody
    public ResponseEntity<ArCalenderGroupDto> getGroupCalendarDetail(
            @RequestParam String arDateStr,
            @RequestParam String groupId) {
        ArCalenderGroupDto dto = arCalenderService.getGroupCalendarDetail(arDateStr, groupId);
        if (dto != null) return ResponseEntity.ok(dto);
        return ResponseEntity.notFound().build();
    }

    /**
     * Thêm mới Lịch Nhóm Ca (Gọi qua thủ tục AR_ADD_CALENDER_DATE_BANCI_P)
     */
    @PostMapping("/api/calender/group/batch_save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> saveGroupCalendarBatch(
            @RequestParam String startDate,
            @RequestParam String endDate,
            @RequestParam String groupId,
            @RequestParam String workShift,
            @RequestParam String restShift) {
        Map<String, Object> response = new HashMap<>();
        try {
            arCalenderService.saveGroupCalendarBatch(startDate, endDate, groupId, workShift, restShift);
            response.put("success", true);
            response.put("message", "Thêm lịch nhóm ca thành công!");
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            response.put("success", false);
            log.error("Failed to batch save group calendar groupId={} startDate={} endDate={}", groupId, startDate, endDate, e);
            response.put("error", "Loi he thong khi them lich nhom ca.");
            return ResponseEntity.internalServerError().body(response);
        }
    }

    /**
     * Cập nhật 1 ngày cấu hình Lịch Nhóm Ca
     */
    @PostMapping("/api/calender/group/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> saveGroupCalendarSingle(
            @RequestBody ArCalenderGroupDto dto) {
        Map<String, Object> response = new HashMap<>();
        try {
            arCalenderService.updateGroupCalendarSingle(dto);
            response.put("success", true);
            response.put("message", "Cập nhật ngày làm việc thành công!");
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            response.put("success", false);
            log.error("Failed to save group calendar single date={} groupId={}", dto.getArDateStr(), dto.getGroupId(), e);
            response.put("error", "Loi he thong khi cap nhat lich nhom ca.");
            return ResponseEntity.internalServerError().body(response);
        }
    }

    // ================= EMP CALENDAR API =================

    @GetMapping("/viewEmpCalendar")
    public String viewEmpCalendar(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/api/calender/emp/month")
    @ResponseBody
    public ResponseEntity<List<ArEmpCalenderDto>> getEmpCalendarMonth(
            @RequestParam(required = false, defaultValue = "0") int year,
            @RequestParam(required = false, defaultValue = "0") int month,
            @RequestParam(required = false) String personId,
            HttpSession session) {
        if (year == 0) year = LocalDate.now().getYear();
        if (month == 0) month = LocalDate.now().getMonthValue();
        String effectivePersonId = resolvePersonIdForRequest(personId, session);
        return ResponseEntity.ok(arCalenderService.getEmpCalendarMonth(year, month, effectivePersonId));
    }

    @GetMapping("/api/calender/emp/detail")
    @ResponseBody
    public ResponseEntity<ArEmpCalenderDto> getEmpCalendarDetail(
            @RequestParam String arDateStr,
            @RequestParam(required = false) String personId,
            HttpSession session) {
        String effectivePersonId = resolvePersonIdForRequest(personId, session);
        ArEmpCalenderDto dto = arCalenderService.getEmpScheduleDetail(effectivePersonId, arDateStr);
        if (dto != null) return ResponseEntity.ok(dto);
        return ResponseEntity.notFound().build();
    }

    @PostMapping("/api/calender/emp/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> saveEmpCalendarDay(
            @RequestBody ArEmpCalenderDto dto,
            HttpSession session) {
        Map<String, Object> response = new HashMap<>();
        try {
            String effectivePersonId = resolvePersonIdForWrite(dto.getPersonId(), session);
            dto.setPersonId(effectivePersonId);
            arCalenderService.saveEmpCalendarDay(dto);
            response.put("success", true);
            response.put("message", "Cập nhật lịch cá nhân thành công!");
            return ResponseEntity.ok(response);
        } catch (SecurityException e) {
            response.put("success", false);
            response.put("error", "Khong co quyen cap nhat lich cua nhan vien khac.");
            return ResponseEntity.status(403).body(response);
        } catch (Exception e) {
            response.put("success", false);
            log.error("Failed to save employee calendar day personId={} date={}", dto.getPersonId(), dto.getArDateStr(), e);
            response.put("error", "Loi he thong khi cap nhat lich ca nhan.");
            return ResponseEntity.internalServerError().body(response);
        }
    }

    private String resolvePersonIdForRequest(String requestedPersonId, HttpSession session) {
        HrUserInfo currentUser = requireAuthenticatedUser(session);
        if (isPrivilegedUser(currentUser)) {
            return (requestedPersonId == null || requestedPersonId.trim().isEmpty())
                    ? currentUser.getPersonId()
                    : requestedPersonId;
        }
        return currentUser.getPersonId();
    }

    private String resolvePersonIdForWrite(String requestedPersonId, HttpSession session) {
        HrUserInfo currentUser = requireAuthenticatedUser(session);
        if (isPrivilegedUser(currentUser)) {
            return (requestedPersonId == null || requestedPersonId.trim().isEmpty())
                    ? currentUser.getPersonId()
                    : requestedPersonId;
        }
        if (requestedPersonId != null && !requestedPersonId.trim().isEmpty()
                && !requestedPersonId.equals(currentUser.getPersonId())) {
            throw new SecurityException("Cross-user calendar update is not allowed");
        }
        return currentUser.getPersonId();
    }

    private HrUserInfo requireAuthenticatedUser(HttpSession session) {
        HrUserInfo currentUser = (HrUserInfo) session.getAttribute("currentHrUser");
        if (currentUser == null || currentUser.getSyUser() == null) {
            throw new SecurityException("Unauthenticated session");
        }
        return currentUser;
    }

    private boolean isPrivilegedUser(HrUserInfo user) {
        String userType = user.getSyUser().getUserType();
        return "ADMIN".equalsIgnoreCase(userType) || "SYS".equalsIgnoreCase(userType);
    }
}

