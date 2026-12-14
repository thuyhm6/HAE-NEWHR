package com.ait.org.orgManage.controller;

import java.io.IOException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import javax.servlet.http.HttpServletResponse;
import javax.servlet.http.HttpSession;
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

import com.ait.exception.BusinessException;
import com.ait.org.orgManage.dto.OrgChangeDetailDto;
import com.ait.org.orgManage.dto.OrgChartNodeDto;
import com.ait.org.orgManage.dto.OrgCodeOptionDto;
import com.ait.org.orgManage.dto.OrgComposeActionRequest;
import com.ait.org.orgManage.dto.OrgComposeDeptDto;
import com.ait.org.orgManage.dto.OrgComposeSaveRequest;
import com.ait.org.orgManage.dto.OrgDeptChangeDto;
import com.ait.org.orgManage.dto.OrgDeptChangeSaveRequest;
import com.ait.org.orgManage.dto.OrgDeptHistoryDto;
import com.ait.org.orgManage.dto.OrgDeptInfoDto;
import com.ait.org.orgManage.dto.OrgDeptManagerCheckDto;
import com.ait.org.orgManage.dto.OrgDeptManagerSaveRequest;
import com.ait.org.orgManage.dto.OrgEmpInfoDto;
import com.ait.org.orgManage.dto.OrgExperienceDto;
import com.ait.org.orgManage.dto.OrgExperienceSaveRequest;
import com.ait.org.orgManage.dto.OrgPreExperienceDto;
import com.ait.org.orgManage.dto.OrgPreExperienceSaveRequest;
import com.ait.org.orgManage.dto.OrgResumeExecuteRequest;
import com.ait.org.orgManage.dto.OrgResumeDetailDto;
import com.ait.org.orgManage.dto.OrgResumeOptionDto;
import com.ait.org.orgManage.dto.OrgResumeSaveRequest;
import com.ait.org.orgManage.dto.OrgResumeProcessDto;
import com.ait.org.orgManage.dto.OrgSeqListRequest;
import com.ait.org.orgManage.service.OrgChangeProcessService;
import com.ait.sy.sys.service.HrAuthenticationService.HrUserInfo;
import com.ait.util.AngularIndexService;

/**
 * Quy trình thay đổi tổ chức - port từ OrgManageCtroller dự án cũ:
 * viewResumeProcess/executeResumeProcess (logic gốc: mỗi lần 1 bước), viewOrgExperirnceInsideList
 * (Kiểm tra quyết định), viewOrgPreExperirnceInsideList (Kiểm tra quyết định dự kiến),
 * viewEmpChangeInfoList / viewOrgChangeInfoList (Lịch sử thay đổi cá nhân / phòng ban) và
 * viewCommonOrgTreeInfo?targetRel=viewChangeInfoList|viewOrgChangePanel (Kiểm tra thay đổi / Lý lịch tổ chức).
 */
@Controller
@RequestMapping("/org/orgManage")
public class OrgChangeProcessController {

    private static final Logger log = LoggerFactory.getLogger(OrgChangeProcessController.class);

    @Autowired
    private OrgChangeProcessService service;

    @Autowired
    private AngularIndexService angularIndexService;

    // ==================== View (giữ URL menu cũ) ====================

    @GetMapping({ "/viewOrgExperirnceInsideList", "/viewOrgPreExperirnceInsideList", "/viewEmpChangeInfoList",
            "/viewOrgChangeInfoList", "/viewCommonOrgTreeInfo" })
    public String viewPage(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    // ==================== Phiên bản / quy trình ====================

    @GetMapping("/api/changeProcess/resumes")
    @ResponseBody
    public ResponseEntity<List<OrgResumeOptionDto>> getResumes() {
        return ResponseEntity.ok(service.getResumeList());
    }

    @GetMapping("/api/changeProcess/process")
    @ResponseBody
    public ResponseEntity<OrgResumeProcessDto> getProcess(@RequestParam String resumeNo) {
        return ResponseEntity.ok(service.getResumeProcess(resumeNo));
    }

    @PostMapping("/api/changeProcess/execute")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> execute(@Valid @RequestBody OrgResumeExecuteRequest request) {
        Map<String, Object> result = new HashMap<>();
        try {
            String message = service.executeResumeProcess(request.getResumeNo(), request.getType());
            boolean ok = "OK".equals(message);
            result.put("success", ok);
            if (ok) {
                result.put("messageKey", "liang.alert.message.org.execute_success");
            } else {
                // Đúng bản cũ: procedure trả message lỗi nghiệp vụ thì hiển thị nguyên văn.
                result.put("message", message);
            }
        } catch (Exception e) {
            log.error("Failed to execute resume process {}", request, e);
            result.put("success", false);
            result.put("messageKey", "liang.alert.message.ess.trans.operation_failure");
            result.put("message", e.getMessage());
        }
        return ResponseEntity.ok(result);
    }

    // ==================== Dropdown ====================

    @GetMapping("/api/changeProcess/resumeDepts")
    @ResponseBody
    public ResponseEntity<List<OrgCodeOptionDto>> getResumeDepts(@RequestParam(required = false) String resumeNo) {
        return ResponseEntity.ok(service.getResumeDeptList(resumeNo));
    }

    @GetMapping("/api/changeProcess/depts")
    @ResponseBody
    public ResponseEntity<List<OrgCodeOptionDto>> getDepts() {
        return ResponseEntity.ok(service.getDeptList());
    }

    @GetMapping("/api/changeProcess/costCenters")
    @ResponseBody
    public ResponseEntity<List<OrgCodeOptionDto>> getCostCenters() {
        return ResponseEntity.ok(service.getCostCenterList());
    }

    // ==================== Kiểm tra quyết định ====================

    @GetMapping("/api/changeProcess/experience/list")
    @ResponseBody
    public ResponseEntity<List<OrgExperienceDto>> getExperienceList(
            @RequestParam(required = false) String resumeNo,
            @RequestParam(required = false) String deptNo,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String experienceType) {
        return ResponseEntity.ok(service.getExperienceList(resumeNo, deptNo, keyword, experienceType));
    }

    @PostMapping("/api/changeProcess/experience/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> saveExperience(@Valid @RequestBody OrgExperienceSaveRequest request) {
        return ResponseEntity.ok(runWrite(() -> service.saveExperience(request),
                "liang.alert.message.ess.trans.Successful_operation",
                "liang.alert.message.ess.trans.operation_failure", "save experience " + request.getSeq()));
    }

    @PostMapping("/api/changeProcess/experience/delete")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> deleteExperience(@Valid @RequestBody OrgSeqListRequest request) {
        return ResponseEntity.ok(runWrite(() -> service.deleteExperiences(request.getResumeNo(), request.getSeqs()),
                "alert.message.delete_success", "alert.message.delete_fail",
                "delete experience " + request.getSeqs()));
    }

    // ==================== Kiểm tra quyết định dự kiến ====================

    @GetMapping("/api/changeProcess/preExperience/list")
    @ResponseBody
    public ResponseEntity<List<OrgPreExperienceDto>> getPreExperienceList(
            @RequestParam(required = false) String resumeNo) {
        return ResponseEntity.ok(service.getPreExperienceList(resumeNo));
    }

    @PostMapping("/api/changeProcess/preExperience/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> savePreExperience(
            @Valid @RequestBody OrgPreExperienceSaveRequest request) {
        return ResponseEntity.ok(runWrite(() -> service.savePreExperiences(request),
                "liang.alert.message.ess.trans.Successful_operation",
                "liang.alert.message.ess.trans.operation_failure", "save pre-experience " + request.getResumeNo()));
    }

    // ==================== Lịch sử thay đổi ====================

    @GetMapping("/api/changeProcess/empChange/list")
    @ResponseBody
    public ResponseEntity<List<OrgExperienceDto>> getEmpChangeList(@RequestParam(required = false) String resumeNo) {
        return ResponseEntity.ok(service.getEmpChangeList(resumeNo));
    }

    @GetMapping("/api/changeProcess/deptChange/list")
    @ResponseBody
    public ResponseEntity<List<OrgDeptChangeDto>> getDeptChangeList(
            @RequestParam(required = false) String resumeNo,
            @RequestParam(required = false) String flag,
            @RequestParam(required = false) String deptNo,
            @RequestParam(required = false) String experienceType) {
        return ResponseEntity.ok(service.getDeptChangeList(resumeNo, flag, deptNo, experienceType));
    }

    @PostMapping("/api/changeProcess/deptChange/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> saveDeptChange(@Valid @RequestBody OrgDeptChangeSaveRequest request) {
        return ResponseEntity.ok(runWrite(() -> service.saveDeptChangeRemarks(request),
                "liang.alert.message.ess.trans.Successful_operation",
                "liang.alert.message.ess.trans.operation_failure", "save dept change " + request.getResumeNo()));
    }

    // ==================== Kiểm tra thay đổi / Lý lịch tổ chức ====================

    @GetMapping("/api/changeProcess/changeDetail/org")
    @ResponseBody
    public ResponseEntity<List<OrgChangeDetailDto>> getChangeDetailOrg(@RequestParam String resumeNo,
            @RequestParam(required = false) String deptNo) {
        return ResponseEntity.ok(service.getChangeDetailOrgList(resumeNo, deptNo));
    }

    @GetMapping("/api/changeProcess/changeDetail/emp")
    @ResponseBody
    public ResponseEntity<List<OrgChangeDetailDto>> getChangeDetailEmp(@RequestParam String resumeNo,
            @RequestParam(required = false) String deptNo) {
        return ResponseEntity.ok(service.getChangeDetailEmpList(resumeNo, deptNo));
    }

    @GetMapping("/api/changeProcess/orgHistory/dept")
    @ResponseBody
    public ResponseEntity<List<OrgDeptHistoryDto>> getDeptHistory(@RequestParam String resumeNo,
            @RequestParam(required = false) String deptNo, HttpSession session) {
        return ResponseEntity.ok(service.getDeptHistoryList(resumeNo, deptNo, currentCpnyId(session)));
    }

    @GetMapping("/api/changeProcess/orgHistory/manager")
    @ResponseBody
    public ResponseEntity<List<OrgDeptHistoryDto>> getDeptManagerHistory(@RequestParam String resumeNo,
            @RequestParam(required = false) String deptNo, HttpSession session) {
        return ResponseEntity.ok(service.getDeptManagerHistoryList(resumeNo, deptNo, currentCpnyId(session)));
    }

    // ==================== Kiểm tra trưởng bộ phận ====================

    @GetMapping("/api/changeProcess/deptManager/list")
    @ResponseBody
    public ResponseEntity<List<OrgDeptManagerCheckDto>> getDeptManagerList(
            @RequestParam(required = false) String resumeNo,
            @RequestParam(required = false) String deptNo,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String errorType) {
        return ResponseEntity.ok(service.getDeptManagerCheckList(resumeNo, deptNo, keyword, errorType));
    }

    @PostMapping("/api/changeProcess/deptManager/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> saveDeptManager(
            @Valid @RequestBody OrgDeptManagerSaveRequest request) {
        return ResponseEntity.ok(runWrite(() -> service.saveDeptManagers(request),
                "liang.alert.message.ess.trans.Successful_operation",
                "liang.alert.message.ess.trans.operation_failure", "save dept manager " + request.getResumeNo()));
    }

    // ==================== Danh sách yêu cầu thay đổi tổ chức (viewResumeList) ====================

    @GetMapping("/api/changeProcess/resume/list")
    @ResponseBody
    public ResponseEntity<List<OrgResumeDetailDto>> getResumeDetailList() {
        return ResponseEntity.ok(service.getResumeDetailList());
    }

    @GetMapping("/api/changeProcess/resume/newDefaults")
    @ResponseBody
    public ResponseEntity<Map<String, String>> getNewResumeDefaults() {
        return ResponseEntity.ok(service.getNewResumeDefaults());
    }

    @PostMapping("/api/changeProcess/resume/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> saveResume(@Valid @RequestBody OrgResumeSaveRequest request) {
        String[] savedSeq = new String[1];
        Map<String, Object> result = runWrite(() -> {
            savedSeq[0] = service.saveResume(request);
            return 1;
        }, "liang.alert.message.ess.trans.Successful_operation",
                "liang.alert.message.ess.trans.operation_failure", "save resume " + request.getNo());
        result.put("seq", savedSeq[0]);
        return ResponseEntity.ok(result);
    }

    @PostMapping("/api/changeProcess/resume/delete")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> deleteResume(@RequestParam("seq") String seq) {
        return ResponseEntity.ok(runWrite(() -> service.deleteResume(seq),
                "liang.alert.message.ess.trans.Successful_operation",
                "liang.alert.message.ess.trans.operation_failure", "delete resume " + seq));
    }

    // ==================== Tổ chức hiện tại (viewCurrentOrgInfo) ====================

    @GetMapping("/api/changeProcess/currentOrg/tree")
    @ResponseBody
    public ResponseEntity<List<OrgCodeOptionDto>> getCurrentOrgTree() {
        return ResponseEntity.ok(service.getCurrentOrgTree());
    }

    /** Thông tin phòng ban + nhân viên (bản cũ viewCurrentOrgDetailInfo); deptNo rỗng = phòng ban gốc. */
    @GetMapping("/api/changeProcess/currentOrg/detail")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> getCurrentOrgDetail(
            @RequestParam(value = "deptNo", required = false) String deptNo) {
        Map<String, Object> result = new HashMap<>();
        result.put("dept", service.getCurrentOrgDetail(deptNo));
        result.put("employees", service.getCurrentOrgEmployees(deptNo));
        return ResponseEntity.ok(result);
    }

    // ==================== Tổ chức lịch sử (viewHistoryOrgInfo) ====================

    @GetMapping("/api/changeProcess/historyOrg/resumeNo")
    @ResponseBody
    public ResponseEntity<Map<String, String>> getHistoryResumeNo(
            @RequestParam(value = "resumeDate", required = false) String resumeDate) {
        return ResponseEntity.ok(service.getHistoryResumeNo(resumeDate));
    }

    @GetMapping("/api/changeProcess/historyOrg/tree")
    @ResponseBody
    public ResponseEntity<List<OrgCodeOptionDto>> getHistoryTree(@RequestParam("resumeNo") String resumeNo) {
        return ResponseEntity.ok(service.getHistoryTree(resumeNo));
    }

    @GetMapping("/api/changeProcess/historyOrg/deptInfo")
    @ResponseBody
    public ResponseEntity<List<OrgDeptInfoDto>> getHistoryDeptInfo(@RequestParam("resumeNo") String resumeNo,
            @RequestParam(value = "deptNo", required = false) String deptNo,
            @RequestParam(value = "sonFlag", required = false) String sonFlag) {
        return ResponseEntity.ok(service.getHistoryDeptInfo(resumeNo, deptNo, sonFlag));
    }

    @GetMapping("/api/changeProcess/historyOrg/employees")
    @ResponseBody
    public ResponseEntity<List<OrgEmpInfoDto>> getHistoryEmpList(@RequestParam("resumeNo") String resumeNo,
            @RequestParam(value = "deptNo", required = false) String deptNo,
            @RequestParam(value = "sonFlag", required = false) String sonFlag) {
        return ResponseEntity.ok(service.getHistoryEmpList(resumeNo, deptNo, sonFlag));
    }

    @GetMapping("/api/changeProcess/historyOrg/deptList")
    @ResponseBody
    public ResponseEntity<List<OrgDeptInfoDto>> getHistoryDeptList(@RequestParam("resumeNo") String resumeNo) {
        return ResponseEntity.ok(service.getHistoryDeptList(resumeNo));
    }

    // ==================== Sơ đồ tổ chức (viewOrgInfo) ====================

    @GetMapping("/api/changeProcess/orgChart")
    @ResponseBody
    public ResponseEntity<List<OrgChartNodeDto>> getOrgChart(
            @RequestParam(value = "deptNo", required = false) String deptNo) {
        return ResponseEntity.ok(service.getOrgChart(deptNo));
    }

    // ==================== Biên soạn tổ chức (viewComposeOrg) ====================

    /** Phòng ban + nhân viên (bản cũ viewModifyOrgInfo + viewModifyEmpInfo); deptNo rỗng = phòng ban gốc. */
    @GetMapping("/api/changeProcess/compose/dept")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> getComposeDept(@RequestParam("resumeNo") String resumeNo,
            @RequestParam(value = "deptNo", required = false) String deptNo) {
        OrgComposeDeptDto dept = service.getComposeDept(resumeNo, deptNo);
        Map<String, Object> result = new HashMap<>();
        result.put("dept", dept);
        result.put("employees", dept == null ? new java.util.ArrayList<>()
                : service.getComposeEmployees(resumeNo, dept.getDeptNo()));
        return ResponseEntity.ok(result);
    }

    @GetMapping("/api/changeProcess/compose/checkManager")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> checkComposeManager(@RequestParam("resumeNo") String resumeNo,
            @RequestParam(value = "deptNo", required = false) String deptNo,
            @RequestParam(value = "personId", required = false) String personId) {
        Map<String, Object> result = new HashMap<>();
        result.put("count", service.countManagerOtherDept(resumeNo, deptNo, personId));
        return ResponseEntity.ok(result);
    }

    @PostMapping("/api/changeProcess/compose/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> saveComposeDept(@Valid @RequestBody OrgComposeSaveRequest request) {
        return ResponseEntity.ok(runWrite(() -> {
            service.saveComposeDept(request);
            return 1;
        }, "liang.alert.message.ess.trans.Successful_operation",
                "liang.alert.message.ess.trans.operation_failure", "save compose dept " + request.getDeptNo()));
    }

    @PostMapping("/api/changeProcess/compose/delete")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> deleteComposeDept(@RequestParam("resumeNo") String resumeNo,
            @RequestParam("deptNo") String deptNo) {
        return ResponseEntity.ok(runProcedure(() -> service.deleteComposeDept(resumeNo, deptNo), true,
                "liang.alert.message.ess.trans.Successful_operation", "delete compose dept " + deptNo));
    }

    @PostMapping("/api/changeProcess/compose/moveEmp")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> moveComposeEmployees(
            @Valid @RequestBody OrgComposeActionRequest request) {
        return ResponseEntity.ok(runWrite(() -> service.moveComposeEmployees(request),
                "liang.alert.message.org.execute_success",
                "liang.alert.message.ess.trans.operation_failure", "move compose employees " + request.getDeptNo()));
    }

    @GetMapping("/api/changeProcess/compose/siblings")
    @ResponseBody
    public ResponseEntity<List<OrgCodeOptionDto>> getSiblingDepts(@RequestParam("resumeNo") String resumeNo,
            @RequestParam(value = "parentDeptNo", required = false) String parentDeptNo) {
        return ResponseEntity.ok(service.getSiblingDepts(resumeNo, parentDeptNo));
    }

    @PostMapping("/api/changeProcess/compose/order")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> saveDeptOrder(@Valid @RequestBody OrgComposeActionRequest request) {
        return ResponseEntity.ok(runWrite(() -> service.saveDeptOrder(request),
                "liang.alert.message.ess.trans.Successful_operation",
                "liang.alert.message.ess.trans.operation_failure", "order depts " + request.getParentDeptNo()));
    }

    @PostMapping("/api/changeProcess/compose/merge")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> mergeDepts(@Valid @RequestBody OrgComposeActionRequest request) {
        return ResponseEntity.ok(runProcedure(() -> service.mergeDepts(request), true,
                "liang.alert.message.ess.trans.Successful_operation", "merge depts " + request.getDeptNo()));
    }

    /** TYPE = SAVE thành công khi PR_SPLIT_ORG trả "OK"; các bước trung gian (INIT/ADD/DELETE/MOVE) chấp nhận rỗng. */
    @PostMapping("/api/changeProcess/compose/split")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> splitDept(@Valid @RequestBody OrgComposeActionRequest request) {
        boolean strict = "SAVE".equals(request.getType());
        return ResponseEntity.ok(runProcedure(() -> service.splitDept(request), strict,
                "liang.alert.message.ess.trans.Successful_operation", "split dept " + request.getType()));
    }

    @GetMapping("/api/changeProcess/compose/splitTemp")
    @ResponseBody
    public ResponseEntity<List<OrgEmpInfoDto>> getSplitTemp(@RequestParam("resumeNo") String resumeNo,
            @RequestParam(value = "deptNo", required = false) String deptNo) {
        return ResponseEntity.ok(service.getSplitTemp(resumeNo, deptNo));
    }

    // ==================== Helper ====================

    @FunctionalInterface
    private interface WriteAction {
        int run() throws Exception;
    }

    private Map<String, Object> runWrite(WriteAction action, String successKey, String failKey, String logContext) {
        Map<String, Object> result = new HashMap<>();
        try {
            int count = action.run();
            result.put("success", true);
            result.put("count", count);
            result.put("messageKey", successKey);
        } catch (BusinessException e) {
            log.warn("Business error when {}: {}", logContext, e.getUserMessage());
            result.put("success", false);
            result.put("messageKey", failKey);
            result.put("errorKey", e.getErrorCode());
            result.put("message", e.getUserMessage());
        } catch (Exception e) {
            log.error("Failed to {}", logContext, e);
            result.put("success", false);
            result.put("messageKey", failKey);
            result.put("message", e.getMessage());
        }
        return result;
    }

    @FunctionalInterface
    private interface ProcedureAction {
        String run() throws Exception;
    }

    /**
     * Gọi thủ tục PKG_RESUME_PROCESS trả message OUT: "OK" = thành công (đúng các action cũ), khác thì trả
     * nguyên message lỗi. strict = false: message rỗng cũng coi là thành công.
     */
    private Map<String, Object> runProcedure(ProcedureAction action, boolean strict, String successKey,
            String logContext) {
        Map<String, Object> result = new HashMap<>();
        try {
            String message = action.run();
            boolean ok = "OK".equals(message) || (!strict && (message == null || message.isEmpty()));
            result.put("success", ok);
            if (ok) {
                result.put("messageKey", successKey);
            } else {
                result.put("messageKey", "liang.alert.message.ess.trans.operation_failure");
                result.put("message", message);
            }
        } catch (BusinessException e) {
            log.warn("Business error when {}: {}", logContext, e.getUserMessage());
            result.put("success", false);
            result.put("messageKey", "liang.alert.message.ess.trans.operation_failure");
            result.put("errorKey", e.getErrorCode());
            result.put("message", e.getUserMessage());
        } catch (Exception e) {
            log.error("Failed to {}", logContext, e);
            result.put("success", false);
            result.put("messageKey", "liang.alert.message.ess.trans.operation_failure");
            result.put("message", e.getMessage());
        }
        return result;
    }

    private String currentCpnyId(HttpSession session) {
        Object user = session.getAttribute("currentHrUser");
        return user instanceof HrUserInfo ? ((HrUserInfo) user).getCpnyId() : null;
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    @ResponseBody
    public ResponseEntity<Map<String, Object>> handleValidationException(MethodArgumentNotValidException e) {
        log.warn("Validation failed: {}", e.getMessage());
        Map<String, Object> response = new HashMap<>();
        response.put("success", false);
        response.put("messageKey", "liang.alert.message.ess.trans.operation_failure");
        response.put("message", e.getBindingResult().getFieldErrors().stream()
                .map(err -> err.getField() + ": " + err.getDefaultMessage())
                .reduce((a, b) -> a + "; " + b).orElse(""));
        return ResponseEntity.ok(response);
    }
}
