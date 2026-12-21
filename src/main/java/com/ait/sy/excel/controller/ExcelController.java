package com.ait.sy.excel.controller;

import com.ait.util.CollectionUtil;
import com.ait.util.excel.ExcelUploadUtil;

import com.ait.ar.attendanceSettings.dto.ArShift010Dto;
import com.ait.ar.attendanceSettings.service.ArShiftService;
import com.ait.sy.basicMaintenance.dto.SyCodeParamDto;
import com.ait.sy.basicMaintenance.service.SyCodeParamService;
import com.ait.sy.excel.service.ExcelService;
import javax.servlet.http.HttpServletResponse;
import org.apache.poi.ss.usermodel.Workbook;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseBody;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

@Controller
@RequestMapping("/sy/excel")
public class ExcelController {
    private static final Logger log = LoggerFactory.getLogger(ExcelController.class);
    private static final long MAX_UPLOAD_SIZE_BYTES = 5L * 1024L * 1024L;

    @Autowired
    private ExcelService excelService;

    @Autowired
    private ArShiftService arShiftService;

    @Autowired
    private SyCodeParamService syCodeParamService;

    /**
     * Download template dung chung.
     * GET /sy/excel/api/downloadTemplate?templateName=AR_SCHEDULE_HAE_Template
     */
    @GetMapping("/api/downloadTemplate")
    public void downloadTemplate(@RequestParam("templateName") String templateName,
                                 HttpServletResponse response) throws IOException {
        downloadTemplateInternal(templateName, response);
    }

    /**
     * Alias cu cho AR_SCHEDULE_HAE.
     */
    @GetMapping("/api/scheduleHae/downloadTemplate")
    public void downloadScheduleHaeTemplate(HttpServletResponse response) throws IOException {
        downloadTemplateInternal("AR_SCHEDULE_HAE_Template", response);
    }

    /**
     * Import file excel dung chung theo templateName.
     * POST /sy/excel/api/importTemplate (multipart)
     */
    @PostMapping({"/api/importTemplate", "/api/upload"})
    @ResponseBody
    public ResponseEntity<Map<String, Object>> importTemplate(@RequestParam("templateName") String templateName,
                                                              @RequestParam("file") MultipartFile file) {
        Map<String, Object> result = new HashMap<>();
        try {
            String validationError = validateUploadFile(file);
            if (validationError != null) {
                result.put("success", false);
                result.put("message", validationError);
                return ResponseEntity.badRequest().body(result);
            }

            List<String> errors = excelService.importTemplate(templateName, file);
            if (errors.isEmpty()) {
                result.put("success", true);
                result.put("message", "Import thanh cong!");
            } else {
                result.put("success", false);
                result.put("errors", errors);
                result.put("message", "Import hoan tat nhung co " + errors.size() + " loi.");
            }
        } catch (IllegalArgumentException e) {
            result.put("success", false);
            result.put("message", e.getMessage());
            return ResponseEntity.badRequest().body(result);
        } catch (Exception e) {
            log.error("Failed to import template file templateName={}", templateName, e);
            result.put("success", false);
            result.put("message", "Loi he thong khi xu ly file import.");
        }
        return ResponseEntity.ok(result);
    }

    /**
     * Alias cu cho upload schedule.
     */
    @PostMapping("/api/scheduleHae/upload")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> importScheduleHaeTemplate(@RequestParam("file") MultipartFile file) {
        return importTemplate("AR_SCHEDULE_HAE_Template", file);
    }

    private String validateUploadFile(MultipartFile file) {
        // Chỉ chấp nhận .xlsx (kiểm tra rỗng, đuôi file, dung lượng)
        String error = ExcelUploadUtil.validate(file, MAX_UPLOAD_SIZE_BYTES);
        if (error != null) {
            return error;
        }

        String contentType = file.getContentType();
        if (contentType == null || contentType.trim().isEmpty()) {
            return "Khong xac dinh duoc dinh dang file upload.";
        }

        Set<String> allowedContentTypes = CollectionUtil.setOf(
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                "application/octet-stream"
        );
        if (!allowedContentTypes.contains(contentType.toLowerCase(Locale.ROOT))) {
            return "Dinh dang file upload khong hop le.";
        }

        return null;
    }

    private void downloadTemplateInternal(String templateName, HttpServletResponse response) throws IOException {
        String normalizedName = normalizeTemplateName(templateName);
        if (normalizedName == null) {
            response.sendError(HttpServletResponse.SC_BAD_REQUEST, "templateName is required.");
            return;
        }

        try (Workbook wb = buildTemplateByName(normalizedName)) {
            response.setContentType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
            String filename = normalizedName + ".xlsx";
            String encodedFilename = URLEncoder.encode(filename, StandardCharsets.UTF_8.name()).replace("+", "%20");
            response.setHeader("Content-Disposition", "attachment; filename*=UTF-8''" + encodedFilename);
            wb.write(response.getOutputStream());
        } catch (IllegalArgumentException ex) {
            response.sendError(HttpServletResponse.SC_BAD_REQUEST, ex.getMessage());
        }
    }

    private String normalizeTemplateName(String templateName) {
        if (templateName == null) {
            return null;
        }
        String value = templateName.trim();
        if (value.isEmpty()) {
            return null;
        }
        if (value.toLowerCase(Locale.ROOT).endsWith(".xlsx")) {
            value = value.substring(0, value.length() - 5);
        }
        return value;
    }

    private Workbook buildTemplateByName(String templateName) {
        if ("AR_SCHEDULE_HAE_Template".equalsIgnoreCase(templateName)) {
            return excelService.buildTemplate(loadShiftList(), loadCodeList("1439"), templateName);
        } else if ("AttendanceApply_add_Template".equalsIgnoreCase(templateName)) {
            return excelService.buildTemplate(loadShiftList(), loadCodeList("21"), templateName);
        } else if ("OvertimeApply_add_Template".equalsIgnoreCase(templateName)) {
            // Xe: CAR_ADDRESS_PARENT_CODE (sst-ot-apply.service.ts); điểm đưa đón = mã con của từng xe.
            List<Map<String, Object>> cars = loadCodeList("90000578");
            return excelService.buildOvertimeApplyTemplate(uniqueLabels(codeToStringPairs(cars)),
                    uniqueLabels(childCodePairs(cars)));
        } else if ("Card_Template".equalsIgnoreCase(templateName)) {
            return excelService.buildCardRecordTemplate();
        } else if ("StartPoint_add_Template".equalsIgnoreCase(templateName)) {
            return excelService.buildStartPointTemplate(loadStartPointGroups(), templateName);
        } else if ("NewEmp_add_Template".equalsIgnoreCase(templateName)) {
            return excelService.buildNewEmpTemplate(loadNewEmpGroups(), templateName);
        } else {
            return excelService.buildTemplate(null, null, templateName);
        }
    }

    /**
     * Danh mục cho file mẫu điều động hàng loạt (experience-batch-list).
     * Thứ tự = cặp cột (tên, mã) D/E..T/U trên sheet Template, khớp HrRecruitManageServiceImpl#importBatchExcel;
     * mã cha đồng bộ với experience-batch-list.component.ts.
     */
    private List<List<String[]>> loadStartPointGroups() {
        List<List<String[]>> groups = new ArrayList<>();
        List<Map<String, Object>> postFamilies = loadCodeList("14015812");
        List<Map<String, Object>> transCodes = loadCodeList("14013956");
        groups.add(uniqueLabels(codeToStringPairs(transCodes)));                // D,E Loại điều động
        groups.add(uniqueLabels(childCodePairs(transCodes)));                   // F,G Lý do (mã con của loại điều động)
        groups.add(uniqueLabels(deptToStringPairs(loadDeptList())));            // H,I Bộ phận
        groups.add(uniqueLabels(codeToStringPairs(postFamilies)));              // J,K Nhóm nhân viên
        groups.add(uniqueLabels(childCodePairs(postGradeParents(postFamilies)))); // L,M Chức vụ
        groups.add(uniqueLabels(codeToStringPairs(loadCodeList("14014036"))));  // N,O Chức danh
        groups.add(uniqueLabels(codeToStringPairs(loadCodeList("13864"))));     // P,Q Loại nhân viên
        groups.add(uniqueLabels(codeToStringPairs(loadCodeList("400098"))));    // R,S Công việc
        groups.add(uniqueLabels(codeToStringPairs(excelService.getCostCenterList()))); // T,U Mã chi phí
        groups.add(uniqueLabels(codeToStringPairs(loadCodeList("14016325"))));  // W,X Bậc lương
        return groups;
    }

    /** Mã cha của "Chức vụ": từng nhóm NV + DEFAULT_POST_GRADE_PARENT ('400001') phía FE. */
    private List<Map<String, Object>> postGradeParents(List<Map<String, Object>> postFamilies) {
        List<Map<String, Object>> parents = new ArrayList<>(postFamilies);
        Map<String, Object> defaultParent = new HashMap<>();
        defaultParent.put("code", "400001");
        defaultParent.put("name", "");
        parents.add(defaultParent);
        return parents;
    }

    /**
     * Danh mục cho file mẫu nhận việc hàng loạt (recruit-batch-list).
     * Thứ tự = cặp cột (tên, mã) trên sheet Template, khớp HrRecruitManageServiceImpl#importRblBatchExcel;
     * mã cha đồng bộ với recruit-batch-list.component.ts (modal sửa).
     */
    private List<List<String[]>> loadNewEmpGroups() {
        List<List<String[]>> groups = new ArrayList<>();
        List<Map<String, Object>> joinTypes = loadCodeList("1359");
        List<Map<String, Object>> postFamilies = loadCodeList("14015812");
        groups.add(uniqueLabels(codeToStringPairs(joinTypes)));                 // G,H   Loại nhập
        groups.add(uniqueLabels(childCodePairs(joinTypes)));                    // I,J   Chi tiết (mã con của loại nhập)
        groups.add(uniqueLabels(deptToStringPairs(loadDeptList())));            // K,L   Bộ phận
        groups.add(uniqueLabels(childCodePairs(postGradeParents(postFamilies)))); // M,N Chức vụ (mã con của nhóm NV)
        groups.add(uniqueLabels(codeToStringPairs(loadCodeList("400098"))));    // O,P   Công việc
        groups.add(uniqueLabels(codeToStringPairs(postFamilies)));              // Q,R   Nhóm nhân viên
        groups.add(uniqueLabels(codeToStringPairs(loadCodeList("13864"))));     // S,T   Loại nhân viên
        groups.add(uniqueLabels(codeToStringPairs(loadCodeList("14014036"))));  // U,V   Chức danh
        groups.add(uniqueLabels(codeToStringPairs(excelService.getCostCenterList()))); // W,X Mã chi phí
        groups.add(uniqueLabels(codeToStringPairs(loadCodeList("13769"))));     // Y,Z   Trình độ
        groups.add(uniqueLabels(codeToStringPairs(loadCodeList("1324"))));      // AG,AH Giới tính
        groups.add(uniqueLabels(codeToStringPairs(loadCodeList("870"))));       // AI,AJ Quốc tịch
        groups.add(uniqueLabels(codeToStringPairs(loadCodeList("210942"))));    // AK,AL Dân tộc
        groups.add(uniqueLabels(codeToStringPairs(loadCodeList("1709"))));      // AM,AN Hôn nhân
        // Trường HAE bổ sung – mã cha theo addRecruitBatchInfo (sqlRecruitManage.xml) dự án cũ
        groups.add(uniqueLabels(codeToStringPairs(loadCodeList("14016325"))));  // AV,AW Bậc lương
        groups.add(uniqueLabels(codeToStringPairs(loadCodeList("14014324"))));  // BA,BB Xếp loại tốt nghiệp
        groups.add(uniqueLabels(codeToStringPairs(loadCodeList("14015514"))));  // BD,BE Ngoại ngữ
        groups.add(uniqueLabels(codeToStringPairs(loadCodeList("400216"))));    // BH,BI Ca làm việc
        groups.add(uniqueLabels(codeToStringPairs(loadCodeList("14015313"))));  // BJ,BK Vị trí làm việc
        return groups;
    }

    /** Gộp mã con của từng mã cha; nhãn = "Tên cha > Tên con", bỏ trùng mã. */
    private List<String[]> childCodePairs(List<Map<String, Object>> parents) {
        Map<String, String[]> byCode = new java.util.LinkedHashMap<>();
        for (Map<String, Object> parent : parents) {
            String parentName = str(parent.get("name"));
            for (Map<String, Object> child : loadCodeList(str(parent.get("code")))) {
                String code = str(child.get("code"));
                if (code.isEmpty() || byCode.containsKey(code)) {
                    continue;
                }
                String label = parentName.isEmpty() ? str(child.get("name")) : parentName + " > " + str(child.get("name"));
                byCode.put(code, new String[]{label, code});
            }
        }
        return new ArrayList<>(byCode.values());
    }

    /** Tên trùng nhau thì thêm "(mã)" để VLOOKUP trong file mẫu trả đúng mã. */
    private List<String[]> uniqueLabels(List<String[]> pairs) {
        Map<String, Integer> count = new HashMap<>();
        for (String[] p : pairs) {
            count.put(p[0], count.getOrDefault(p[0], 0) + 1);
        }
        for (String[] p : pairs) {
            if (p[0].isEmpty() || count.get(p[0]) > 1) {
                p[0] = (p[0].isEmpty() ? "" : p[0] + " ") + "(" + p[1] + ")";
            }
        }
        return pairs;
    }

    private List<Map<String, Object>> loadDeptList() {
        try {
            return excelService.getDeptList();
        } catch (Exception ignored) {
            return new ArrayList<>();
        }
    }

    private List<String[]> codeToStringPairs(List<Map<String, Object>> codeList) {
        List<String[]> pairs = new ArrayList<>();
        for (Map<String, Object> item : codeList) {
            pairs.add(new String[]{str(item.get("name")), str(item.get("code"))});
        }
        return pairs;
    }

    private List<String[]> deptToStringPairs(List<Map<String, Object>> deptList) {
        List<String[]> pairs = new ArrayList<>();
        for (Map<String, Object> item : deptList) {
            // mapUnderscoreToCamelCase=true: DEPTNO → deptno, ORG_NAME_LOCAL → orgNameLocal
            pairs.add(new String[]{str(item.get("orgNameLocal")), str(item.get("deptno"))});
        }
        return pairs;
    }

    private String str(Object o) {
        return o == null ? "" : o.toString();
    }

    private List<Map<String, Object>> loadShiftList() {
        List<Map<String, Object>> shiftList = new ArrayList<>();
        try {
            List<ArShift010Dto> shifts = arShiftService.getShiftList(null, null);
            if (shifts != null) {
                for (ArShift010Dto s : shifts) {
                    Map<String, Object> item = new HashMap<>();
                    item.put("shiftNo", s.getShiftNo());
                    String name = s.getNameVi();
                    if (name == null || name.trim().isEmpty()) {
                        name = s.getShiftNo();
                    }
                    item.put("nameVi", name);
                    shiftList.add(item);
                }
            }
        } catch (Exception ignored) {
            // Bo qua loi, tra ve danh sach rong de van tao duoc template.
        }
        return shiftList;
    }

    private List<Map<String, Object>> loadCodeList(String parentCode) {
        List<Map<String, Object>> typeList = new ArrayList<>();
        try {
            List<SyCodeParamDto> types = syCodeParamService.getList(parentCode, null);
            if (types != null) {
                for (SyCodeParamDto t : types) {
                    Map<String, Object> item = new HashMap<>();
                    item.put("code", t.getCodeNo());
                    String name = t.getNameVi();
                    if (name == null || name.trim().isEmpty()) {
                        name = t.getCodeNo();
                    }
                    item.put("name", name);
                    typeList.add(item);
                }
            }
        } catch (Exception ignored) {
            // Bo qua loi, tra ve danh sach rong de van tao duoc template.
        }
        return typeList;
    }
}
