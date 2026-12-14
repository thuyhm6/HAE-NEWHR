package com.ait.ess.viewDept.controller;

import com.ait.ess.viewDept.dto.UseOfAnnualLeaveDto;
import com.ait.ess.viewDept.service.UseOfAnnualLeaveService;
import com.ait.util.AngularIndexService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseBody;

import javax.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;

/**
 * Tình hình sử dụng phép năm (nội vụ và trưởng bộ phận) - port từ viewDeptPerCtroller#viewUseOfAnnualLeaveList
 * dự án cũ. Tách controller riêng (cùng base path /ess/viewDept) để không làm phình EssViewDeptController.
 */
@Controller
@RequestMapping("/ess/viewDept")
public class EssUseOfAnnualLeaveController {

    @Autowired
    private AngularIndexService angularIndexService;

    @Autowired
    private UseOfAnnualLeaveService useOfAnnualLeaveService;

    @GetMapping("/viewUseOfAnnualLeaveList")
    public String viewUseOfAnnualLeaveList(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    /** Danh sách phép năm - varYear dạng YYYY (trống = năm hiện tại); deptNos nối bằng dấu phẩy. */
    @GetMapping("/api/useOfAnnualLeave/list")
    @ResponseBody
    public ResponseEntity<List<UseOfAnnualLeaveDto>> getList(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String deptNos,
            @RequestParam(required = false) String empOffice,
            @RequestParam(required = false) String empTypeCode,
            @RequestParam(required = false) String varYear) {
        return ResponseEntity.ok(useOfAnnualLeaveService.getList(keyword, deptNos, empOffice, empTypeCode, varYear));
    }
}
