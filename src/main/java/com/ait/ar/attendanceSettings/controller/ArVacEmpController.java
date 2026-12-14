package com.ait.ar.attendanceSettings.controller;

import com.ait.ar.attendanceSettings.dto.ArVacEmpDto;
import com.ait.ar.attendanceSettings.service.ArVacEmpService;
import com.ait.exception.BusinessException;
import com.ait.util.AngularIndexService;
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

import javax.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Quản lý sử dụng phép năm (/ar/attendanceSettings/viewVacEmpList) - port từ
 * CompanyCalendarCtroller#viewVacEmpList / #saveEmpVacInfo / #executeVacClear dự án cũ.
 */
@Controller
@RequestMapping("/ar/attendanceSettings")
public class ArVacEmpController {

    private static final Logger log = LoggerFactory.getLogger(ArVacEmpController.class);

    @Autowired
    private ArVacEmpService arVacEmpService;

    @Autowired
    private AngularIndexService angularIndexService;

    @GetMapping("/viewVacEmpList")
    public String viewVacEmpList(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/api/vacEmp/list")
    @ResponseBody
    public ResponseEntity<List<ArVacEmpDto>> getVacEmpList(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String deptNos,
            @RequestParam(required = false) String deptNo,
            @RequestParam(required = false) String sonFlag,
            @RequestParam(required = false) String vacId,
            @RequestParam(required = false) String empOffice,
            @RequestParam(required = false) String postGradeNo) {
        ArVacEmpDto params = new ArVacEmpDto();
        params.setKeyword(keyword);
        params.setDeptNos(deptNos);
        params.setSearchDeptNo(deptNo);
        params.setSonFlag(sonFlag);
        params.setVacId(vacId);
        params.setEmpOffice(empOffice);
        params.setSearchPostGradeNo(postGradeNo);
        return ResponseEntity.ok(arVacEmpService.getVacEmpList(params));
    }

    /** body: { items: [{ vacationNo, addVac, remark }] } */
    @PostMapping("/api/vacEmp/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> save(@RequestBody Map<String, List<Map<String, Object>>> body) {
        Map<String, Object> result = new HashMap<>();
        try {
            arVacEmpService.saveVacInfo(body == null ? null : body.get("items"));
            result.put("success", true);
            result.put("messageKey", "alert.message.add_success");
        } catch (BusinessException e) {
            result.put("success", false);
            result.put("messageKey", e.getErrorCode());
            result.put("message", e.getUserMessage());
        } catch (Exception e) {
            log.error("[vacEmp] save error", e);
            result.put("success", false);
            result.put("messageKey", "alert.message.add_fail");
            result.put("message", e.getMessage());
        }
        return ResponseEntity.ok(result);
    }

    /**
     * Thanh toán phép năm trước - body: { clearYear, payScheduleNo }.
     * Như bản cũ: chỉ cho thanh toán năm hiện tại và trong tháng 1, 2.
     */
    @PostMapping("/api/vacEmp/clear")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> clear(@RequestBody Map<String, String> body) {
        Map<String, Object> result = new HashMap<>();
        String clearYear = body == null ? null : body.get("clearYear");
        String payScheduleNo = body == null ? null : body.get("payScheduleNo");
        LocalDate today = LocalDate.now();
        if (!String.valueOf(today.getYear()).equals(clearYear)) {
            result.put("success", false);
            result.put("messageKey", "alert.message.QINGXUANZEDANGQIANNIAN.b");
            return ResponseEntity.ok(result);
        }
        if (today.getMonthValue() > 2) {
            result.put("success", false);
            result.put("messageKey", "alert.message.QINGSUANZHINENGZAIYIERYUEFEN.b");
            return ResponseEntity.ok(result);
        }
        try {
            arVacEmpService.executeVacClear(clearYear, payScheduleNo);
            result.put("success", true);
            result.put("messageKey", "pa.salary.canShu.caozuo_success");
        } catch (BusinessException e) {
            result.put("success", false);
            result.put("messageKey", e.getErrorCode());
            result.put("message", e.getUserMessage());
        } catch (Exception e) {
            log.error("[vacEmp] clear error, year={}, paySchedule={}", clearYear, payScheduleNo, e);
            result.put("success", false);
            result.put("messageKey", "pa.salary.canShu.caozuo_fail");
            result.put("message", e.getMessage());
        }
        return ResponseEntity.ok(result);
    }
}
