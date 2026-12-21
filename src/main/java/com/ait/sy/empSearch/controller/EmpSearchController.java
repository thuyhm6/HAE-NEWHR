package com.ait.sy.empSearch.controller;

import com.ait.sy.empSearch.dto.EmpSearchDeptDto;
import com.ait.sy.empSearch.dto.EmpSearchDto;
import com.ait.sy.empSearch.service.EmpSearchService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseBody;

import java.util.List;

/**
 * API cho popup tìm nhân viên dùng chung (frontend shared/emp-search-input).
 * Điều kiện: (UPPER(EMPID) LIKE %key% OR CONVERTTOUNSIGN(UPPER(LOCAL_NAME)) LIKE CONVERTTOUNSIGN(UPPER(%key%))).
 */
@Controller
@RequestMapping("/common/empSearch")
public class EmpSearchController {

    @Autowired
    private EmpSearchService service;

    @GetMapping("/api/list")
    @ResponseBody
    public ResponseEntity<List<EmpSearchDto>> getEmployees(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String deptNo,
            @RequestParam(required = false) String status,
            @RequestParam(required = false, defaultValue = "false") boolean includeAdmin,
            @RequestParam(required = false, defaultValue = "false") boolean authorizedOnly) {
        return ResponseEntity.ok(service.getEmployeeList(keyword, deptNo, status, includeAdmin, authorizedOnly));
    }

    @GetMapping("/api/depts")
    @ResponseBody
    public ResponseEntity<List<EmpSearchDeptDto>> getDepts() {
        return ResponseEntity.ok(service.getDeptList());
    }
}
