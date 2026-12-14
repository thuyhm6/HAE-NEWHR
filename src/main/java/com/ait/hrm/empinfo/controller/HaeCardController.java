package com.ait.hrm.empinfo.controller;

import com.ait.hrm.empinfo.dto.HaeCardDto;
import com.ait.hrm.empinfo.dto.HaeCardSearchDto;
import com.ait.hrm.empinfo.service.HaeCardService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseBody;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * API Thẻ nhân sự HAE (/hrm/empinfo/viewHAECardInfoList - view ở HrEmpinfoController#viewHAECardInfoList).
 * Port từ EmpInfoCtroller#viewHAECardInfoList dự án cũ.
 */
@Controller
@RequestMapping("/hrm/empinfo")
public class HaeCardController {

    private static final Logger log = LoggerFactory.getLogger(HaeCardController.class);

    @Autowired
    private HaeCardService service;

    /**
     * Tra cứu và trả về dữ liệu thẻ của các nhân viên thỏa điều kiện.
     * Kết quả gồm: total (số NV thỏa điều kiện), truncated (đã cắt bớt theo MAX_CARDS), cards.
     */
    @GetMapping("/api/haeCard/list")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> getCards(HaeCardSearchDto params) {
        Map<String, Object> result = new HashMap<>();
        try {
            List<HaeCardDto.Employee> employees = service.findEmployees(params);
            boolean truncated = employees.size() > HaeCardService.MAX_CARDS;
            List<HaeCardDto.Employee> target = truncated ? employees.subList(0, HaeCardService.MAX_CARDS) : employees;
            result.put("success", true);
            result.put("total", employees.size());
            result.put("truncated", truncated);
            result.put("maxCards", HaeCardService.MAX_CARDS);
            result.put("cards", service.buildCards(target));
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            log.error("Failed to load HAE cards", e);
            result.put("success", false);
            result.put("messageKey", "common.loadError");
            return ResponseEntity.status(500).body(result);
        }
    }
}
