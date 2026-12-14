package com.ait.ar.attendanceMintenance.controller;

import com.ait.ar.attendanceMintenance.dto.ArDetailCalculateDto;
import com.ait.ar.attendanceMintenance.dto.ArSupervisorOptionDto;
import com.ait.ar.attendanceMintenance.service.ArDetailCalculateService;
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
import org.springframework.web.bind.annotation.ResponseBody;

import javax.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** Port từ ArDetailCalculateCtroller (viewArDetailCalculate / detailCalculate) dự án cũ. */
@Controller
@RequestMapping("/ar/attendanceMintenance")
public class ArDetailCalculateController {

    private static final Logger log = LoggerFactory.getLogger(ArDetailCalculateController.class);

    @Autowired
    private ArDetailCalculateService arDetailCalculateService;

    @Autowired
    private AngularIndexService angularIndexService;

    @GetMapping("/viewArDetailCalculate")
    public String viewArDetailCalculate(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    /** Danh sách NV chấm công cho loại tính "theo NV chấm công" (port getArSupervisorList). */
    @GetMapping("/api/detailCalculate/supervisors")
    @ResponseBody
    public ResponseEntity<List<ArSupervisorOptionDto>> getSupervisors() {
        return ResponseEntity.ok(arDetailCalculateService.getSupervisorList());
    }

    /**
     * Chạy tính công chi tiết. Dự án cũ hiển thị nguyên chuỗi trả về của thủ tục
     * (tham số INOUT empid) vào vùng #ardetail_calculateResult - trả về trong "result".
     */
    @PostMapping("/api/detailCalculate/run")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> runDetailCalculate(@RequestBody ArDetailCalculateDto params) {
        Map<String, Object> response = new HashMap<>();
        try {
            ArDetailCalculateDto result = arDetailCalculateService.runDetailCalculate(params);
            response.put("success", true);
            response.put("result", result.getPersonId());
        } catch (Exception e) {
            log.error("Failed to run AR_DETAIL_CAL_P", e);
            response.put("success", false);
            response.put("message", e.getMessage());
        }
        return ResponseEntity.ok(response);
    }
}
