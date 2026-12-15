package com.ait.evs.manage.controller;

import com.ait.util.excel.ExcelUploadUtil;
import com.ait.util.CollectionUtil;

import com.ait.evs.manage.dto.EvsAffirmRuleDto;
import com.ait.evs.manage.dto.EvsCodeOptionDto;
import com.ait.evs.manage.service.EvsCommonService;
import com.ait.evs.manage.dto.EvsResultEmpDto;
import com.ait.evs.manage.dto.EvsAffirmTarget1AbilityDto;
import com.ait.evs.manage.dto.EvsAffirmTarget1Dto;
import com.ait.evs.manage.dto.EvsAffirmTarget2AbilityDto;
import com.ait.evs.manage.dto.EvsAffirmTarget2Dto;
import com.ait.evs.manage.dto.EvsAffirmorSetupDto;
import com.ait.evs.manage.dto.EvsConfirmTarget1Dto;
import com.ait.evs.manage.dto.EvsEvsBySelfHaeDto;
import com.ait.evs.manage.dto.EvsPersonalTargetSaveRequest;
import com.ait.evs.manage.dto.EvsResultPrintDto;
import com.ait.evs.manage.dto.EvsResumeFileDto;
import com.ait.evs.manage.dto.EvsEvsBySelfSSTAbilityDto;
import com.ait.evs.manage.dto.EvsItemAbilityDto;
import com.ait.evs.manage.dto.EvsFormulaDto;
import com.ait.evs.manage.dto.EvsGradeDto;
import com.ait.evs.manage.dto.EvsItemDto;
import com.ait.evs.manage.dto.EvsItemParamDto;
import com.ait.evs.manage.dto.EvsItemSstDto;
import com.ait.evs.manage.dto.EvsParamDto;
import com.ait.evs.manage.dto.EvsParamObjectDto;
import com.ait.evs.manage.dto.EvsPersonalTargetDto;
import com.ait.evs.manage.dto.EvsResumeDto;
import com.ait.evs.manage.dto.EvsResultDto;
import com.ait.evs.manage.dto.EvsScheduleDto;
import com.ait.evs.manage.dto.EvsScoreDto;
import com.ait.evs.manage.service.EvsAffirmRuleService;
import com.ait.evs.manage.service.EvsResultEmpService;
import com.ait.evs.manage.service.EvsAffirmTarget1AbilityService;
import com.ait.evs.manage.service.EvsAffirmTarget2AbilityService;
import com.ait.evs.manage.service.EvsAffirmTarget1Service;
import com.ait.evs.manage.service.EvsAffirmTarget2Service;
import com.ait.evs.manage.service.EvsAffirmorSetupService;
import com.ait.evs.manage.service.EvsConfirmTarget1Service;
import com.ait.evs.manage.service.EvsEvsBySelfHaeService;
import com.ait.evs.manage.service.EvsEvsBySelfSSTAbilityService;
import com.ait.evs.manage.service.EvsFormulaService;
import com.ait.evs.manage.service.EvsItemParamService;
import com.ait.evs.manage.service.EvsItemService;
import com.ait.evs.manage.service.EvsGradeService;
import com.ait.evs.manage.service.EvsParamObjectService;
import com.ait.evs.manage.service.EvsParamService;
import com.ait.evs.manage.service.EvsPersonalTargetService;
import com.ait.evs.manage.service.EvsResumeService;
import com.ait.evs.manage.service.EvsResultService;
import com.ait.evs.manage.service.EvsScheduleService;
import com.ait.evs.manage.service.EvsScoreService;
import com.ait.sy.sys.dto.DataTablesResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import javax.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Controller
@RequestMapping("/evs/manage")
public class EvsManageController {

    private static final Logger log = LoggerFactory.getLogger(EvsManageController.class);

    @Autowired
    private com.ait.util.AngularIndexService angularIndexService;

    @Autowired
    private EvsResumeService evsResumeService;

    @Autowired
    private EvsScheduleService evsScheduleService;

    @Autowired
    private EvsGradeService evsGradeService;

    @Autowired
    private EvsParamService evsParamService;

    @Autowired
    private EvsParamObjectService evsParamObjectService;

    @Autowired
    private EvsAffirmRuleService evsAffirmRuleService;

    @Autowired
    private EvsFormulaService evsFormulaService;

    @Autowired
    private EvsScoreService evsScoreService;

    @Autowired
    private EvsAffirmorSetupService evsAffirmorSetupService;

    @Autowired
    private EvsResultService evsResultService;

    @Autowired
    private EvsItemService evsItemService;

    @Autowired
    private EvsItemParamService evsItemParamService;

    @Autowired
    private EvsPersonalTargetService evsPersonalTargetService;

    @Autowired
    private EvsConfirmTarget1Service evsConfirmTarget1Service;

    @Autowired
    private EvsEvsBySelfHaeService evsEvsBySelfHaeService;

    @Autowired
    private EvsEvsBySelfSSTAbilityService evsEvsBySelfSSTAbilityService;

    @Autowired
    private EvsAffirmTarget1AbilityService evsAffirmTarget1AbilityService;

    @Autowired
    private EvsAffirmTarget2AbilityService evsAffirmTarget2AbilityService;

    @Autowired
    private EvsAffirmTarget1Service evsAffirmTarget1Service;

    @Autowired
    private EvsAffirmTarget2Service evsAffirmTarget2Service;

    @Autowired
    private EvsResultEmpService evsResultEmpService;

    @Autowired
    private EvsCommonService evsCommonService;

    @GetMapping("/viewResumeList")
    public String viewResumeList(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/api/resume/list")
    @ResponseBody
    public ResponseEntity<List<EvsResumeDto>> getResumeList(
            @RequestParam(required = false) String yearSearch,
            @RequestParam(required = false) String cycleSearch,
            @RequestParam(required = false) String evsType) {
        EvsResumeDto params = new EvsResumeDto();
        params.setYearSearch(yearSearch);
        params.setCycleSearch(cycleSearch);
        params.setEvsType(evsType);
        return ResponseEntity.ok(evsResumeService.getList(params));
    }

    @GetMapping("/api/resume/{seq}")
    @ResponseBody
    public ResponseEntity<EvsResumeDto> getResumeOne(@PathVariable String seq) {
        return ResponseEntity.ok(evsResumeService.getOne(seq));
    }

    @GetMapping("/api/resume/evsResumeList")
    @ResponseBody
    public ResponseEntity<List<EvsResumeDto>> getEvsResumeList(
            @RequestParam(required = false) String evsType,
            @RequestParam(required = false) String evsLevel
        ) {
        EvsResumeDto params = new EvsResumeDto();
        params.setEvsType(evsType);
        params.setEvsLevel(evsLevel);
        return ResponseEntity.ok(evsResumeService.getEvsResumeList(params));
    }

    @PostMapping("/api/resume/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> saveResume(@RequestBody EvsResumeDto dto) {
        try {
            evsResumeService.save(dto);
            // Trả seq để frontend upload các file đã chọn khi đang Thêm mới.
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true, "seq", dto.getSeq(),
                    "messageKey", "alert.message.add_success"));
        } catch (Exception e) {
            log.error("Lỗi lưu đợt đánh giá: {}", e.getMessage(), e);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "messageKey", "alert.message.add_fail",
                    "message", e.getMessage()));
        }
    }

    @PostMapping("/api/resume/delete")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> deleteResume(@RequestBody Map<String, String> body) {
        try {
            evsResumeService.delete(body.get("seq"));
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true, "messageKey", "alert.message.delete_success"));
        } catch (Exception e) {
            log.error("Lỗi xóa đợt đánh giá seq={}: {}", body.get("seq"), e.getMessage(), e);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "messageKey", "alert.message.delete_fail",
                    "message", e.getMessage()));
        }
    }

    // ── File đính kèm đợt đánh giá (viewAddResumeInfo bản cũ, ESS_FILE APPLY_TYPE = EVS_RESUME) ──
    // Tải file dùng chung GET /ess/empinfo/api/files/download/{fileNo}.

    @GetMapping("/api/resume/files")
    @ResponseBody
    public ResponseEntity<List<EvsResumeFileDto>> getResumeFiles(@RequestParam String seq) {
        return ResponseEntity.ok(evsResumeService.getFiles(seq));
    }

    @PostMapping("/api/resume/files/upload")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> uploadResumeFile(@RequestParam("seq") String seq,
                                                                @RequestParam("file") MultipartFile file) {
        try {
            evsResumeService.uploadFile(seq, file);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true, "messageKey", "alert.message.add_success"));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "messageKey", "alert.message.add_fail",
                    "message", e.getMessage()));
        } catch (Exception e) {
            log.error("Lỗi upload file đợt đánh giá seq={}: {}", seq, e.getMessage(), e);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "messageKey", "alert.message.add_fail"));
        }
    }

    @PostMapping("/api/resume/files/delete")
    @ResponseBody
    @SuppressWarnings("unchecked")
    public ResponseEntity<Map<String, Object>> deleteResumeFiles(@RequestBody Map<String, Object> body) {
        String seq = body.get("seq") == null ? null : String.valueOf(body.get("seq"));
        List<String> fileNos = new ArrayList<>();
        if (body.get("fileNos") instanceof List) {
            for (Object o : (List<Object>) body.get("fileNos")) {
                if (o != null) fileNos.add(String.valueOf(o));
            }
        }
        try {
            evsResumeService.deleteFiles(seq, fileNos);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true, "messageKey", "alert.message.delete_success"));
        } catch (Exception e) {
            log.error("Lỗi xóa file đợt đánh giá seq={}: {}", seq, e.getMessage(), e);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "messageKey", "alert.message.delete_fail"));
        }
    }

    // ── Quy trình đánh giá (EVS_SCHEDULE) ────────────────────────────────────

    @GetMapping("/viewEvsSchedulePanel")
    public String viewEvsSchedulePanel(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/api/schedule/list")
    @ResponseBody
    public ResponseEntity<List<EvsScheduleDto>> getScheduleList(
            @RequestParam(required = false) String resumeSeq,
            @RequestParam(required = false) String scheduleType,
            @RequestParam(required = false) String evsType) {
        EvsScheduleDto params = new EvsScheduleDto();
        params.setResumeSeq(resumeSeq);
        params.setScheduleType(scheduleType);
        params.setEvsType(evsType);
        return ResponseEntity.ok(evsScheduleService.getList(params));
    }

    @PostMapping("/api/schedule/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> saveScheduleBatch(@RequestBody List<EvsScheduleDto> list) {
        try {
            evsScheduleService.saveBatch(list);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true, "messageKey", "alert.message.add_success"));
        } catch (Exception e) {
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "messageKey", "alert.message.add_fail",
                    "message", e.getMessage()));
        }
    }

    @PostMapping("/api/schedule/delete")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> deleteScheduleBatch(@RequestBody EvsScheduleDto body) {
        try {
            evsScheduleService.deleteBatch(body.getSeqs());
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true, "messageKey", "alert.message.delete_success"));
        } catch (Exception e) {
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "messageKey", "alert.message.delete_fail",
                    "message", e.getMessage()));
        }
    }

    // ── Tiêu chuẩn đánh giá (EVS_PARAM panel) ────────────────────────────────

    @GetMapping("/viewEvsParamPanel")
    public String viewEvsParamPanel(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    // -- Cấp đánh giá (EVS_GRADE) --

    @GetMapping("/api/evsGrade/list")
    @ResponseBody
    public ResponseEntity<List<EvsGradeDto>> getEvsGradeList(
            @RequestParam(required = false) String resumeSeq,
            @RequestParam(required = false) String evsType) {
        EvsGradeDto params = new EvsGradeDto();
        params.setResumeSeq(resumeSeq);
        params.setEvsType(evsType);
        return ResponseEntity.ok(evsGradeService.getList(params));
    }

    @PostMapping("/api/evsGrade/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> saveEvsGradeBatch(@RequestBody List<EvsGradeDto> list) {
        try {
            evsGradeService.saveBatch(list);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true, "messageKey", "alert.message.add_success"));
        } catch (Exception e) {
            log.error("Lỗi save EvsGrade: {}", e.getMessage(), e);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "messageKey", "alert.message.add_fail",
                    "message", e.getMessage()));
        }
    }

    @PostMapping("/api/evsGrade/delete")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> deleteEvsGradeBatch(@RequestBody EvsGradeDto body) {
        try {
            evsGradeService.deleteBatch(body.getSeqs());
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true, "messageKey", "alert.message.delete_success"));
        } catch (Exception e) {
            log.error("Lỗi delete EvsGrade: {}", e.getMessage(), e);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "messageKey", "alert.message.delete_fail",
                    "message", e.getMessage()));
        }
    }

    // -- Hạng mục / Bảng / Nhóm / Chức vụ đánh giá (EVS_PARAM) --

    @GetMapping("/api/evsParam/list")
    @ResponseBody
    public ResponseEntity<List<EvsParamDto>> getEvsParamList(
            @RequestParam(required = false) String resumeSeq,
            @RequestParam(required = false) String paramType,
            @RequestParam(required = false) String evsType) {
        EvsParamDto params = new EvsParamDto();
        params.setResumeSeq(resumeSeq);
        params.setParamType(paramType);
        params.setEvsType(evsType);
        return ResponseEntity.ok(evsParamService.getList(params));
    }

    @GetMapping("/api/evsParam/groupOptions")
    @ResponseBody
    public ResponseEntity<List<EvsParamDto>> getEvsParamGroupOptions(
            @RequestParam(required = false) String resumeSeq) {
        return ResponseEntity.ok(evsParamService.getGroupOptions(resumeSeq));
    }

    @PostMapping("/api/evsParam/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> saveEvsParamBatch(@RequestBody List<EvsParamDto> list) {
        try {
            evsParamService.saveBatch(list);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true, "messageKey", "alert.message.add_success"));
        } catch (Exception e) {
            log.error("Lỗi save EvsParam: {}", e.getMessage(), e);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "messageKey", "alert.message.add_fail",
                    "message", e.getMessage()));
        }
    }

    @PostMapping("/api/evsParam/delete")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> deleteEvsParamBatch(@RequestBody EvsParamDto body) {
        try {
            evsParamService.deleteBatch(body.getSeqs());
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true, "messageKey", "alert.message.delete_success"));
        } catch (Exception e) {
            log.error("Lỗi delete EvsParam: {}", e.getMessage(), e);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "messageKey", "alert.message.delete_fail",
                    "message", e.getMessage()));
        }
    }

    // -- Đối tượng đánh giá (EVS_PARAM_OBJECT) --

    @GetMapping("/api/evsParamObject/list")
    @ResponseBody
    public ResponseEntity<List<EvsParamObjectDto>> getEvsParamObjectList(
            @RequestParam(required = false) String resumeSeq,
            @RequestParam(required = false) String evsType) {
        EvsParamObjectDto params = new EvsParamObjectDto();
        params.setResumeSeq(resumeSeq);
        params.setEvsType(evsType);
        return ResponseEntity.ok(evsParamObjectService.getList(params));
    }

    @PostMapping("/api/evsParamObject/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> saveEvsParamObjectBatch(@RequestBody List<EvsParamObjectDto> list) {
        try {
            evsParamObjectService.saveBatch(list);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true, "messageKey", "alert.message.add_success"));
        } catch (Exception e) {
            log.error("Lỗi save EvsParamObject: {}", e.getMessage(), e);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "messageKey", "alert.message.add_fail",
                    "message", e.getMessage()));
        }
    }

    @PostMapping("/api/evsParamObject/delete")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> deleteEvsParamObjectBatch(@RequestBody EvsParamObjectDto body) {
        try {
            evsParamObjectService.deleteBatch(body.getSeqs());
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true, "messageKey", "alert.message.delete_success"));
        } catch (Exception e) {
            log.error("Lỗi delete EvsParamObject: {}", e.getMessage(), e);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "messageKey", "alert.message.delete_fail",
                    "message", e.getMessage()));
        }
    }

    // -- Người đánh giá (EVS_AFFIRM_RULE) --

    @GetMapping("/api/evsAffirmRule/list")
    @ResponseBody
    public ResponseEntity<List<EvsAffirmRuleDto>> getEvsAffirmRuleList(
            @RequestParam(required = false) String resumeSeq) {
        EvsAffirmRuleDto params = new EvsAffirmRuleDto();
        params.setResumeSeq(resumeSeq);
        return ResponseEntity.ok(evsAffirmRuleService.getList(params));
    }

    @PostMapping("/api/evsAffirmRule/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> saveEvsAffirmRuleBatch(@RequestBody List<EvsAffirmRuleDto> list) {
        try {
            evsAffirmRuleService.saveBatch(list);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true, "messageKey", "alert.message.add_success"));
        } catch (Exception e) {
            log.error("Lỗi save EvsAffirmRule: {}", e.getMessage(), e);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "messageKey", "alert.message.add_fail",
                    "message", e.getMessage()));
        }
    }

    @PostMapping("/api/evsAffirmRule/delete")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> deleteEvsAffirmRuleBatch(@RequestBody EvsAffirmRuleDto body) {
        try {
            evsAffirmRuleService.deleteBatch(body.getSeqs());
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true, "messageKey", "alert.message.delete_success"));
        } catch (Exception e) {
            log.error("Lỗi delete EvsAffirmRule: {}", e.getMessage(), e);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "messageKey", "alert.message.delete_fail",
                    "message", e.getMessage()));
        }
    }

    // ── Công thức đánh giá (EVS_FORMULA) ─────────────────────────────────────

    @GetMapping("/viewEvsFormulaList")
    public String viewEvsFormulaList(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/api/evsFormula/formulaOptions")
    @ResponseBody
    public ResponseEntity<List<EvsFormulaDto>> getEvsFormulaOptions() {
        return ResponseEntity.ok(evsFormulaService.getFormulaOptions());
    }

    @GetMapping("/api/evsFormula/list")
    @ResponseBody
    public ResponseEntity<List<EvsFormulaDto>> getEvsFormulaList(
            @RequestParam(required = false) String codeNo,
            @RequestParam(required = false) String codeName,
            @RequestParam(required = false) String activity) {
        EvsFormulaDto params = new EvsFormulaDto();
        params.setCodeNoSearch(codeNo);
        params.setCodeNameSearch(codeName);
        params.setActivitySearch(activity);
        return ResponseEntity.ok(evsFormulaService.getList(params));
    }

    @GetMapping("/api/evsFormula/{seq}")
    @ResponseBody
    public ResponseEntity<EvsFormulaDto> getEvsFormulaOne(@PathVariable String seq) {
        return ResponseEntity.ok(evsFormulaService.getOne(seq));
    }

    @PostMapping("/api/evsFormula/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> saveEvsFormula(@RequestBody EvsFormulaDto dto) {
        evsFormulaService.save(dto);
        return ResponseEntity.ok(CollectionUtil.mapOf("success", true));
    }

    @PostMapping("/api/evsFormula/delete")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> deleteEvsFormula(@RequestBody Map<String, String> body) {
        evsFormulaService.delete(body.get("seq"));
        return ResponseEntity.ok(CollectionUtil.mapOf("success", true));
    }

    // ── Tỷ lệ phân bổ (EVS_SCORE) ────────────────────────────────────────────

    @GetMapping("/viewEvsDistributionRatePanel")
    public String viewEvsDistributionRatePanel(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/api/evsScore/list")
    @ResponseBody
    public ResponseEntity<List<EvsScoreDto>> getEvsScoreList(
            @RequestParam(required = false) String resumeSeq,
            @RequestParam(required = false) String scoreType,
            @RequestParam(required = false) String activity,
            @RequestParam(required = false) String evsType) {
        EvsScoreDto params = new EvsScoreDto();
        params.setResumeSeq(resumeSeq);
        params.setScoreTypeSearch(scoreType);
        params.setActivitySearch(activity);
        params.setEvsType(evsType);
        return ResponseEntity.ok(evsScoreService.getList(params));
    }

    @GetMapping("/api/evsScore/{seq}")
    @ResponseBody
    public ResponseEntity<EvsScoreDto> getEvsScoreOne(@PathVariable String seq) {
        return ResponseEntity.ok(evsScoreService.getOne(seq));
    }

    @PostMapping("/api/evsScore/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> saveEvsScore(@RequestBody EvsScoreDto dto) {
        evsScoreService.save(dto);
        return ResponseEntity.ok(CollectionUtil.mapOf("success", true));
    }

    @PostMapping("/api/evsScore/delete")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> deleteEvsScore(@RequestBody Map<String, String> body) {
        evsScoreService.delete(body.get("seq"));
        return ResponseEntity.ok(CollectionUtil.mapOf("success", true));
    }

    // ── Đối tượng đánh giá và người đánh giá (EVS_OBJECT + EVS_AFFIRM) ────────

    @GetMapping("/viewEvsAffirmorSetup")
    public String viewEvsAffirmorSetup(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/api/affirmorSetup/list")
    @ResponseBody
    public ResponseEntity<List<EvsAffirmorSetupDto>> getAffirmorSetupList(
            @RequestParam(required = false) String resumeSeq,
            @RequestParam(required = false) String deptNos,
            @RequestParam(required = false) String affirmorKeyword,
            @RequestParam(required = false) String evsType,
            @RequestParam(required = false) String searchDeptNo,
            @RequestParam(required = false) String sonFlag,
            @RequestParam(required = false) String searchType) {
        EvsAffirmorSetupDto params = new EvsAffirmorSetupDto();
        params.setResumeSeq(resumeSeq);
        params.setDeptNos(deptNos);
        params.setAffirmorKeyword(affirmorKeyword);
        params.setEvsType(evsType);
        params.setSearchDeptNo(searchDeptNo);
        params.setSonFlag(sonFlag);
        params.setSearchType(searchType);
        return ResponseEntity.ok(evsAffirmorSetupService.getList(params));
    }

    /** SendEvsEmailTask của dự án cũ - gửi email cho người đánh giá và đối tượng của đợt. */
    @PostMapping("/api/affirmorSetup/sendEmail")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> sendAffirmorSetupEmail(@RequestBody EvsAffirmorSetupDto dto) {
        try {
            int sent = evsAffirmorSetupService.sendActivityEmail(dto.getResumeSeq());
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true, "sent", sent,
                    "messageKey", "pa.salary.canShu.caozuo_success"));
        } catch (Exception e) {
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "message", e.getMessage()));
        }
    }

    // ── Bộ lọc dùng chung (thay tag ait:evsCodeMulti của JSP cũ) ─────────────

    /** paramType: GROUP / FAMILY / LIST - mã EVS_PARAM của đợt đánh giá. */
    @GetMapping("/api/common/paramCodes")
    @ResponseBody
    public ResponseEntity<List<EvsCodeOptionDto>> getEvsParamCodes(
            @RequestParam(required = false) String resumeSeq,
            @RequestParam(required = false) String paramType) {
        return ResponseEntity.ok(evsCommonService.getParamCodes(resumeSeq, paramType));
    }

    /** Phòng ban của đối tượng mà người đăng nhập đánh giá ở cấp affirmLevel (limit EVS_DEPT1..4). */
    @GetMapping("/api/common/affirmDepts")
    @ResponseBody
    public ResponseEntity<List<EvsCodeOptionDto>> getEvsAffirmDepts(
            @RequestParam(required = false) String resumeSeq,
            @RequestParam(required = false) String affirmLevel) {
        return ResponseEntity.ok(evsCommonService.getAffirmDepts(resumeSeq, affirmLevel));
    }

    // ── Thiết lập người xác nhận (EVS_OBJECT_CONFIRM) ────────────────────────

    @GetMapping("/viewEvsConfirmSetupList")
    public String viewEvsConfirmSetupList(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/api/confirmSetup/list")
    @ResponseBody
    public ResponseEntity<List<EvsAffirmorSetupDto>> getConfirmSetupList(
            @RequestParam(required = false) String resumeSeq,
            @RequestParam(required = false) String searchDeptNo,
            @RequestParam(required = false) String sonFlag) {
        EvsAffirmorSetupDto params = new EvsAffirmorSetupDto();
        params.setResumeSeq(resumeSeq);
        params.setSearchDeptNo(searchDeptNo);
        params.setSonFlag(sonFlag);
        return ResponseEntity.ok(evsAffirmorSetupService.getConfirmList(params));
    }

    @PostMapping("/api/confirmSetup/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> saveConfirmSetup(@RequestBody List<EvsAffirmorSetupDto> list) {
        try {
            evsAffirmorSetupService.saveConfirmBatch(list);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true, "messageKey", "alert.message.add_success"));
        } catch (Exception e) {
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "message", e.getMessage()));
        }
    }

    // ── Tình trạng đăng ký mục tiêu (EVS_OBJECT + EVS_ITEM_SST) ──────────────

    @GetMapping("/viewEvsTargetInfoList")
    public String viewEvsTargetInfoList(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/api/targetInfo/list")
    @ResponseBody
    public ResponseEntity<List<EvsAffirmorSetupDto>> getTargetInfoList(
            @RequestParam(required = false) String resumeSeq,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String personId,
            @RequestParam(required = false) String searchDeptNo,
            @RequestParam(required = false) String sonFlag,
            @RequestParam(required = false) String evsGroups) {
        EvsAffirmorSetupDto params = new EvsAffirmorSetupDto();
        params.setResumeSeq(resumeSeq);
        params.setKeyword(keyword);
        params.setPersonId(personId);
        params.setSearchDeptNo(searchDeptNo);
        params.setSonFlag(sonFlag);
        params.setEvsGroups(evsGroups);
        return ResponseEntity.ok(evsAffirmorSetupService.getTargetInfoList(params));
    }

    @GetMapping("/api/affirmorSetup/searchEmployee")
    @ResponseBody
    public ResponseEntity<List<EvsAffirmorSetupDto>> searchEmployee(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String resumeSeq) {
        EvsAffirmorSetupDto params = new EvsAffirmorSetupDto();
        params.setAffirmorKeyword(keyword);
        params.setResumeSeq(resumeSeq);
        return ResponseEntity.ok(evsAffirmorSetupService.searchEmployee(params));
    }

    @PostMapping("/api/affirmorSetup/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> saveAffirmorSetup(
            @RequestBody List<EvsAffirmorSetupDto> list) {
        try {
            evsAffirmorSetupService.saveBatch(list);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true));
        } catch (Exception e) {
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "message", e.getMessage()));
        }
    }

    @PostMapping("/api/affirmorSetup/addObject")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> addEvsObject(@RequestBody EvsAffirmorSetupDto dto) {
        try {
            evsAffirmorSetupService.addObject(dto);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true));
        } catch (Exception e) {
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "message", e.getMessage()));
        }
    }

    @PostMapping("/api/affirmorSetup/createTarget")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> createEvsTarget(@RequestBody EvsAffirmorSetupDto dto) {
        try {
            evsAffirmorSetupService.createTarget(dto);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true));
        } catch (Exception e) {
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "message", e.getMessage()));
        }
    }

    @PostMapping("/api/affirmorSetup/evsStart")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> evsStart(@RequestBody EvsAffirmorSetupDto dto) {
        try {
            evsAffirmorSetupService.evsStart(dto);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true));
        } catch (Exception e) {
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "message", e.getMessage()));
        }
    }

    @PostMapping("/api/affirmorSetup/delete")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> deleteAffirmorSetup(@RequestBody List<String> seqList) {
        try {
            evsAffirmorSetupService.deleteObjects(seqList);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true));
        } catch (Exception e) {
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "message", e.getMessage()));
        }
    }

    @PostMapping("/api/affirmorSetup/importExcel")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> importAffirmorSetupExcel(
            @RequestParam("resumeSeq") String resumeSeq,
            @RequestParam("file") MultipartFile file) {
        Map<String, Object> result = new HashMap<>();
        try {
            if (file == null || file.isEmpty()) {
                result.put("success", false);
                result.put("message", "Vui lòng chọn file Excel để import.");
                return ResponseEntity.badRequest().body(result);
            }
            String filename = file.getOriginalFilename();
            if (!ExcelUploadUtil.isXlsxFileName(filename)) {
                result.put("success", false);
                result.put("message", ExcelUploadUtil.MSG_ONLY_XLSX);
                return ResponseEntity.badRequest().body(result);
            }
            if (resumeSeq == null || resumeSeq.trim().isEmpty()) {
                result.put("success", false);
                result.put("message", "Vui lòng chọn tên đánh giá trước khi import.");
                return ResponseEntity.badRequest().body(result);
            }

            List<String> errors = evsAffirmorSetupService.importExcel(resumeSeq, file);
            if (errors.isEmpty()) {
                result.put("success", true);
                result.put("message", "Import thành công!");
            } else {
                result.put("success", false);
                result.put("errors", errors);
                result.put("message", "Import hoàn tất nhưng có " + errors.size() + " lỗi.");
            }
        } catch (Exception e) {
            result.put("success", false);
            result.put("message", "Lỗi hệ thống khi xử lý file import: " + e.getMessage());
        }
        return ResponseEntity.ok(result);
    }

    // ── Kết quả đánh giá (EVS_OBJECT - viewEvsResult) ────────────────────────

    @GetMapping("/viewEvsResult")
    public String viewEvsResult(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    /**
     * Tra cứu và in phiếu đánh giá - thay /evs/manage/viewConfirmTargetInfoPrint bản cũ.
     * Body: { resumeSeq, seqList: [EVS_OBJECT.SEQ...] }.
     */
    @PostMapping("/api/evsResult/printInfo")
    @ResponseBody
    @SuppressWarnings("unchecked")
    public ResponseEntity<List<EvsResultPrintDto>> getEvsResultPrintInfo(@RequestBody Map<String, Object> body) {
        String resumeSeq = body.get("resumeSeq") == null ? null : String.valueOf(body.get("resumeSeq"));
        List<String> seqList = new ArrayList<>();
        Object raw = body.get("seqList");
        if (raw instanceof List) {
            for (Object o : (List<Object>) raw) {
                if (o != null && !String.valueOf(o).isEmpty()) seqList.add(String.valueOf(o));
            }
        }
        return ResponseEntity.ok(evsResultService.getPrintInfo(resumeSeq, seqList));
    }

    @GetMapping("/api/evsResult/list")
    @ResponseBody
    public ResponseEntity<List<EvsResultDto>> getEvsResultList(
            @RequestParam(required = false) String resumeSeq,
            @RequestParam(required = false) String deptNos,
            @RequestParam(required = false) String empSearch,
            @RequestParam(required = false) String statusFilter,
            @RequestParam(required = false) String evsType,
            @RequestParam(required = false) String evsGroups) {
        EvsResultDto params = new EvsResultDto();
        params.setResumeSeq(resumeSeq);
        params.setDeptNos(deptNos);
        params.setEvsGroups(evsGroups);
        params.setEmpSearch(empSearch);
        params.setStatusFilter(statusFilter);
        params.setEvsType(evsType);
        return ResponseEntity.ok(evsResultService.getList(params));
    }

    @GetMapping("/api/evsResult/summary")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> getEvsResultSummary(
            @RequestParam(required = false) String resumeSeq,
            @RequestParam(required = false) String evsType) {
        EvsResultDto params = new EvsResultDto();
        params.setResumeSeq(resumeSeq);
        params.setEvsType(evsType);
        return ResponseEntity.ok(evsResultService.getSummary(params));
    }

    @PostMapping("/api/evsResult/evaluateEnd")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> evaluateEnd(@RequestBody EvsResultDto dto) {
        try {
            evsResultService.evaluateEnd(dto);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true));
        } catch (Exception e) {
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "message", e.getMessage()));
        }
    }

    @PostMapping("/api/evsResult/changeStatus")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> changeEvsResultStatus(@RequestBody EvsResultDto dto) {
        try {
            evsResultService.changeStatus(dto);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true));
        } catch (Exception e) {
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "message", e.getMessage()));
        }
    }

    @PostMapping("/api/evsResult/copyGrade")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> copyEvsGrade(@RequestBody EvsResultDto dto) {
        try {
            evsResultService.copyGrade(dto);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true));
        } catch (Exception e) {
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "message", e.getMessage()));
        }
    }

    /** Import điểm đánh giá từ Excel - importEvsAffirmTargetExcel (ExcelImportCtroller) dự án cũ. */
    @PostMapping("/api/evsResult/importExcel")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> importEvsResultExcel(
            @RequestParam("resumeSeq") String resumeSeq,
            @RequestParam("file") MultipartFile file) {
        Map<String, Object> result = new HashMap<>();
        String invalid = ExcelUploadUtil.validate(file);
        if (invalid != null) {
            result.put("success", false);
            result.put("message", invalid);
            return ResponseEntity.ok(result);
        }
        if (resumeSeq == null || resumeSeq.trim().isEmpty()) {
            result.put("success", false);
            result.put("message", "Vui lòng chọn tên đánh giá trước khi import.");
            return ResponseEntity.ok(result);
        }
        try {
            evsResultService.importAffirmExcel(resumeSeq, file);
            result.put("success", true);
            result.put("messageKey", "pa.salary.canShu.caozuo_success");
        } catch (com.ait.evs.manage.service.impl.EvsResultServiceImpl.ImportValidationException e) {
            result.put("success", false);
            result.put("errors", e.getErrors());
            result.put("message", e.getMessage());
        } catch (Exception e) {
            result.put("success", false);
            result.put("message", "Lỗi hệ thống khi xử lý file import: " + e.getMessage());
        }
        return ResponseEntity.ok(result);
    }

    @GetMapping("/api/evsResult/stdRate")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> getEvsStdRate(
            @RequestParam("resumeSeq") String resumeSeq) {
        EvsResultDto params = new EvsResultDto();
        params.setResumeSeq(resumeSeq);
        return ResponseEntity.ok(evsResultService.getStandardRate(params));
    }

    @PostMapping("/api/evsResult/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> saveEvsResult(@RequestBody List<EvsResultDto> list) {
        try {
            evsResultService.saveFinalResult(list);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true));
        } catch (Exception e) {
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "message", e.getMessage()));
        }
    }

    // ── Chỉ tiêu đánh giá (EVS_ITEM) ─────────────────────────────────────────

    @GetMapping("/viewEvsItemPanel")
    public String viewEvsItemPanel(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/api/evsItem/list")
    @ResponseBody
    public ResponseEntity<List<EvsItemDto>> getEvsItemList(
            @RequestParam(required = false) String resumeSeq,
            @RequestParam(required = false) String groupNo) {
        EvsItemDto params = new EvsItemDto();
        params.setResumeSeq(resumeSeq);
        params.setGroupNo(groupNo);
        return ResponseEntity.ok(evsItemService.getList(params));
    }

    @PostMapping("/api/evsItem/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> saveEvsItem(@RequestBody List<EvsItemDto> list) {
        try {
            evsItemService.saveBatch(list);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true));
        } catch (Exception e) {
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "message", e.getMessage()));
        }
    }

    @PostMapping("/api/evsItem/delete")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> deleteEvsItem(@RequestBody Map<String, List<String>> body) {
        try {
            evsItemService.deleteBatch(body.get("seqs"));
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true));
        } catch (Exception e) {
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "message", e.getMessage()));
        }
    }

    // ── Hạng mục chỉ tiêu chỉ định (EVS_ITEM_PARAM) ──────────────────────────

    @GetMapping("/api/evsItemParam/list")
    @ResponseBody
    public ResponseEntity<List<EvsItemParamDto>> getEvsItemParamList(
            @RequestParam(required = false) String resumeSeq,
            @RequestParam(required = false) String groupNo,
            @RequestParam(required = false) String evsGroup,
            @RequestParam(required = false) String evsOccGroup) {
        EvsItemParamDto params = new EvsItemParamDto();
        params.setResumeSeq(resumeSeq);
        params.setGroupNo(groupNo);
        params.setEvsGroup(evsGroup);
        params.setEvsOccGroup(evsOccGroup);
        return ResponseEntity.ok(evsItemParamService.getList(params));
    }

    @PostMapping("/api/evsItemParam/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> saveEvsItemParam(@RequestBody List<EvsItemParamDto> list) {
        try {
            evsItemParamService.saveBatch(list);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true));
        } catch (Exception e) {
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "message", e.getMessage()));
        }
    }

    @PostMapping("/api/evsItemParam/delete")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> deleteEvsItemParam(@RequestBody Map<String, List<String>> body) {
        try {
            evsItemParamService.deleteBatch(body.get("seqs"));
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true));
        } catch (Exception e) {
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "message", e.getMessage()));
        }
    }

    // ── Đăng ký mục tiêu cá nhân (EVS_ITEM_SST) ──────────────────────────────

    @GetMapping("/viewRegPersonalTarget")
    public String viewRegPersonalTarget(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/api/personalTarget/objectInfo")
    @ResponseBody
    public ResponseEntity<EvsPersonalTargetDto> getPersonalTargetObjectInfo(
            @RequestParam(required = false) String resumeSeq) {
        EvsPersonalTargetDto params = new EvsPersonalTargetDto();
        params.setResumeSeq(resumeSeq);
        return ResponseEntity.ok(evsPersonalTargetService.getObjectInfo(params));
    }

    @GetMapping("/api/personalTarget/itemList")
    @ResponseBody
    public ResponseEntity<List<EvsItemSstDto>> getPersonalTargetItemList(
            @RequestParam(required = false) String evsObjectSeq) {
        EvsItemSstDto params = new EvsItemSstDto();
        params.setEvsObjectSeq(evsObjectSeq);
        return ResponseEntity.ok(evsPersonalTargetService.getItemList(params));
    }

    @PostMapping("/api/personalTarget/saveItem")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> savePersonalTargetItem(@RequestBody EvsItemSstDto dto) {
        try {
            evsPersonalTargetService.saveItem(dto);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true));
        } catch (Exception e) {
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "message", e.getMessage()));
        }
    }

    /** Lưu tạm thời (flag=0) / Thực hiện (flag=1) toàn bộ mục tiêu - addRegPersonalTarget bản cũ. */
    @PostMapping("/api/personalTarget/saveAll")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> saveAllPersonalTarget(@RequestBody EvsPersonalTargetSaveRequest request) {
        try {
            evsPersonalTargetService.saveAll(request);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true, "messageKey", "pa.salary.canShu.caozuo_success"));
        } catch (Exception e) {
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "messageKey", "pa.salary.canShu.caozuo_fail",
                    "message", e.getMessage()));
        }
    }

    @PostMapping("/api/personalTarget/deleteItem")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> deletePersonalTargetItem(@RequestBody EvsItemSstDto dto) {
        try {
            evsPersonalTargetService.deleteItem(dto);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true));
        } catch (Exception e) {
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "message", e.getMessage()));
        }
    }

    // ── Xác nhận mục tiêu lần 1 (EVS_OBJECT + EVS_AFFIRM level 1) ────────────

    @GetMapping("/viewConfirmTarget1")
    public String viewConfirmTarget1(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    // ── Xác nhận mục tiêu lần 2 (EVS_OBJECT + EVS_AFFIRM level 2) ────────────

    @GetMapping("/viewConfirmTarget2")
    public String viewConfirmTarget2(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/api/confirmTarget2/objectList")
    @ResponseBody
    public ResponseEntity<DataTablesResponse<EvsConfirmTarget1Dto>> getConfirmTarget2ObjectList(
            @RequestParam(required = false) String resumeSeq,
            @RequestParam(required = false) String evsType,
            @RequestParam(required = false) String evsDepts,
            @RequestParam(required = false) String evsGroups,
            @RequestParam(defaultValue = "1") int draw,
            @RequestParam(defaultValue = "0") int start,
            @RequestParam(defaultValue = "50") int length) {
        EvsConfirmTarget1Dto params = new EvsConfirmTarget1Dto();
        params.setResumeSeq(resumeSeq);
        params.setEvsType(evsType);
        params.setEvsDepts(evsDepts);
        params.setEvsGroups(evsGroups);
        params.setAffirmLevel("2");
        params.setDraw(draw);
        params.setStart(start);
        params.setLength(length);
        return ResponseEntity.ok(evsConfirmTarget1Service.getObjectList(params));
    }

    @GetMapping("/api/confirmTarget2/objectInfo")
    @ResponseBody
    public ResponseEntity<EvsPersonalTargetDto> getConfirmTarget2ObjectInfo(
            @RequestParam String evsObjectSeq) {
        return ResponseEntity.ok(evsConfirmTarget1Service.getObjectInfoBySeq(evsObjectSeq));
    }

    @PostMapping("/api/confirmTarget2/confirm")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> confirmTarget2(@RequestBody EvsConfirmTarget1Dto dto) {
        try {
            dto.setAffirmLevel("2");
            evsConfirmTarget1Service.confirm(dto);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true));
        } catch (Exception e) {
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "message", e.getMessage()));
        }
    }

    // ── Đánh giá bản thân HAE (EVS_OBJECT + EVS_ITEM_SST.EVS_SCORE) ─────────────

    @GetMapping("/viewEvsBySelfHTSV")
    public String viewEvsBySelfHTSV(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/api/evsBySelfHAE/objectList")
    @ResponseBody
    public ResponseEntity<DataTablesResponse<EvsEvsBySelfHaeDto>> getEvsBySelfHAEObjectList(
            @RequestParam(required = false) String resumeSeq,
            @RequestParam(required = false) String evsType,
            @RequestParam(defaultValue = "1") int draw,
            @RequestParam(defaultValue = "0") int start,
            @RequestParam(defaultValue = "50") int length) {
        EvsEvsBySelfHaeDto params = new EvsEvsBySelfHaeDto();
        params.setResumeSeq(resumeSeq);
        params.setEvsType(evsType);
        params.setDraw(draw);
        params.setStart(start);
        params.setLength(length);
        return ResponseEntity.ok(evsEvsBySelfHaeService.getObjectList(params));
    }

    @GetMapping("/api/evsBySelfHAE/objectInfo")
    @ResponseBody
    public ResponseEntity<EvsPersonalTargetDto> getEvsBySelfHAEObjectInfo(
            @RequestParam String evsObjectSeq) {
        return ResponseEntity.ok(evsEvsBySelfHaeService.getObjectInfoBySeq(evsObjectSeq));
    }

    @PostMapping("/api/evsBySelfHAE/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> saveEvsBySelfHAE(@RequestBody EvsEvsBySelfHaeDto dto) {
        try {
            evsEvsBySelfHaeService.save(dto);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true));
        } catch (Exception e) {
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "message", e.getMessage()));
        }
    }

    // ── Đánh giá năng lực bản thân SST (EVS_ITEM_SCORE.EVS_SCORE) ────────────────

    @GetMapping("/viewEvsBySelfSSTAbility")
    public String viewEvsBySelfSSTAbility(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/api/evsBySelfSSTAbility/itemList")
    @ResponseBody
    public ResponseEntity<List<EvsItemAbilityDto>> getEvsBySelfSSTAbilityItemList(
            @RequestParam(required = false) String resumeSeq) {
        EvsEvsBySelfSSTAbilityDto params = new EvsEvsBySelfSSTAbilityDto();
        params.setResumeSeq(resumeSeq);
        return ResponseEntity.ok(evsEvsBySelfSSTAbilityService.getItemList(params));
    }

    @PostMapping("/api/evsBySelfSSTAbility/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> saveEvsBySelfSSTAbility(
            @RequestBody EvsEvsBySelfSSTAbilityDto dto) {
        try {
            evsEvsBySelfSSTAbilityService.save(dto);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true));
        } catch (Exception e) {
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "message", e.getMessage()));
        }
    }

    // ── Đánh giá lần 1 (EVS_AFFIRM level 1 - nhập điểm + cấp đánh giá) ─────────

    @GetMapping("/viewAffirmTarget1")
    public String viewAffirmTarget1(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/api/affirmTarget1/objectList")
    @ResponseBody
    public ResponseEntity<DataTablesResponse<EvsAffirmTarget1Dto>> getAffirmTarget1ObjectList(
            @RequestParam(required = false) String resumeSeq,
            @RequestParam(required = false) String evsType,
            @RequestParam(required = false) String deptNo,
            @RequestParam(required = false) List<String> evsGroups,
            @RequestParam(defaultValue = "1") int draw,
            @RequestParam(defaultValue = "0") int start,
            @RequestParam(defaultValue = "50") int length) {
        EvsAffirmTarget1Dto params = new EvsAffirmTarget1Dto();
        params.setResumeSeq(resumeSeq);
        params.setEvsType(evsType);
        params.setSearchDeptNo(deptNo);
        params.setEvsGroups(evsGroups);
        params.setAffirmLevel("1");
        params.setDraw(draw);
        params.setStart(start);
        params.setLength(length);
        return ResponseEntity.ok(evsAffirmTarget1Service.getObjectList(params));
    }

    @GetMapping("/api/affirmTarget1/gradeSummary")
    @ResponseBody
    public ResponseEntity<List<Map<String, Object>>> getAffirmTarget1GradeSummary(
            @RequestParam(required = false) String resumeSeq) {
        EvsAffirmTarget1Dto params = new EvsAffirmTarget1Dto();
        params.setResumeSeq(resumeSeq);
        params.setAffirmLevel("1");
        return ResponseEntity.ok(evsAffirmTarget1Service.getGradeSummary(params));
    }

    @GetMapping("/api/affirmTarget1/standardRate")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> getAffirmTarget1StandardRate(
            @RequestParam(required = false) String resumeSeq) {
        EvsResultDto params = new EvsResultDto();
        params.setResumeSeq(resumeSeq);
        return ResponseEntity.ok(evsResultService.getStandardRate(params));
    }

    @PostMapping("/api/affirmTarget1/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> saveAffirmTarget1(@RequestBody EvsAffirmTarget1Dto dto) {
        try {
            dto.setAffirmLevel("1");
            evsAffirmTarget1Service.saveBatch(dto);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true));
        } catch (Exception e) {
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "message", e.getMessage()));
        }
    }

    @PostMapping("/api/affirmTarget1/execute")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> executeAffirmTarget1(@RequestBody EvsAffirmTarget1Dto dto) {
        try {
            dto.setAffirmLevel("1");
            evsAffirmTarget1Service.executeActivity(dto);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true));
        } catch (Exception e) {
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "message", e.getMessage()));
        }
    }

    @GetMapping("/api/affirmTarget1/objectInfo")
    @ResponseBody
    public ResponseEntity<EvsPersonalTargetDto> getAffirmTarget1ObjectInfo(
            @RequestParam String evsObjectSeq) {
        return ResponseEntity.ok(evsAffirmTarget1Service.getObjectInfoBySeq(evsObjectSeq));
    }

    @GetMapping("/api/affirmTarget1/itemList")
    @ResponseBody
    public ResponseEntity<List<EvsItemSstDto>> getAffirmTarget1ItemList(
            @RequestParam String evsObjectSeq) {
        return ResponseEntity.ok(evsAffirmTarget1Service.getItemList(evsObjectSeq));
    }

    @PostMapping("/api/affirmTarget1/saveDetail")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> saveAffirmTarget1Detail(@RequestBody EvsAffirmTarget1Dto dto) {
        try {
            dto.setAffirmLevel("1");
            evsAffirmTarget1Service.saveDetail(dto);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true));
        } catch (Exception e) {
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "message", e.getMessage()));
        }
    }

    @PostMapping("/api/affirmTarget1/confirmDetail")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> confirmAffirmTarget1Detail(@RequestBody EvsAffirmTarget1Dto dto) {
        try {
            dto.setAffirmLevel("1");
            evsAffirmTarget1Service.confirmDetail(dto);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true));
        } catch (Exception e) {
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "message", e.getMessage()));
        }
    }

    @PostMapping("/api/affirmTarget1/rejectDetail")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> rejectAffirmTarget1Detail(@RequestBody EvsAffirmTarget1Dto dto) {
        try {
            evsAffirmTarget1Service.rejectDetail(dto);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true));
        } catch (Exception e) {
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "message", e.getMessage()));
        }
    }

    // ── Đánh giá năng lực lần 1 (EVS_AFFIRM level 1 - dropdown năng lực) ────────

    @GetMapping("/viewAffirmTarget1Ability")
    public String viewAffirmTarget1Ability(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/api/affirmTarget1Ability/itemList")
    @ResponseBody
    public ResponseEntity<List<EvsItemAbilityDto>> getAffirmTarget1AbilityItemList(
            @RequestParam String evsObjectSeq) {
        EvsAffirmTarget1AbilityDto params = new EvsAffirmTarget1AbilityDto();
        params.setSeq(evsObjectSeq);
        return ResponseEntity.ok(evsAffirmTarget1AbilityService.getItemList(params));
    }

    @PostMapping("/api/affirmTarget1Ability/saveDetail")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> saveAffirmTarget1AbilityDetail(
            @RequestBody EvsAffirmTarget1AbilityDto dto) {
        try {
            evsAffirmTarget1AbilityService.saveDetail(dto);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true));
        } catch (Exception e) {
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "message", e.getMessage()));
        }
    }

    @PostMapping("/api/affirmTarget1Ability/confirmDetail")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> confirmAffirmTarget1AbilityDetail(
            @RequestBody EvsAffirmTarget1AbilityDto dto) {
        try {
            evsAffirmTarget1AbilityService.confirmDetail(dto);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true));
        } catch (Exception e) {
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "message", e.getMessage()));
        }
    }

    @PostMapping("/api/affirmTarget1Ability/rejectDetail")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> rejectAffirmTarget1AbilityDetail(
            @RequestBody EvsAffirmTarget1AbilityDto dto) {
        try {
            evsAffirmTarget1AbilityService.rejectDetail(dto);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true));
        } catch (Exception e) {
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "message", e.getMessage()));
        }
    }

    // ── Đánh giá năng lực lần 2 (EVS_AFFIRM level 2 - dropdown năng lực) ────────

    @GetMapping("/viewAffirmTarget2Ability")
    public String viewAffirmTarget2Ability(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/api/affirmTarget2Ability/itemList")
    @ResponseBody
    public ResponseEntity<List<EvsItemAbilityDto>> getAffirmTarget2AbilityItemList(
            @RequestParam String evsObjectSeq) {
        EvsAffirmTarget2AbilityDto params = new EvsAffirmTarget2AbilityDto();
        params.setSeq(evsObjectSeq);
        return ResponseEntity.ok(evsAffirmTarget2AbilityService.getItemList(params));
    }

    @PostMapping("/api/affirmTarget2Ability/saveDetail")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> saveAffirmTarget2AbilityDetail(
            @RequestBody EvsAffirmTarget2AbilityDto dto) {
        try {
            evsAffirmTarget2AbilityService.saveDetail(dto);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true));
        } catch (Exception e) {
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "message", e.getMessage()));
        }
    }

    @PostMapping("/api/affirmTarget2Ability/confirmDetail")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> confirmAffirmTarget2AbilityDetail(
            @RequestBody EvsAffirmTarget2AbilityDto dto) {
        try {
            evsAffirmTarget2AbilityService.confirmDetail(dto);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true));
        } catch (Exception e) {
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "message", e.getMessage()));
        }
    }

    @PostMapping("/api/affirmTarget2Ability/rejectDetail")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> rejectAffirmTarget2AbilityDetail(
            @RequestBody EvsAffirmTarget2AbilityDto dto) {
        try {
            evsAffirmTarget2AbilityService.rejectDetail(dto);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true));
        } catch (Exception e) {
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "message", e.getMessage()));
        }
    }

    // ── Đánh giá lần 2 (EVS_AFFIRM level 2 - nhập điểm + cấp đánh giá) ─────────

    @GetMapping("/viewAffirmTarget2")
    public String viewAffirmTarget2(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/api/affirmTarget2/objectList")
    @ResponseBody
    public ResponseEntity<DataTablesResponse<EvsAffirmTarget2Dto>> getAffirmTarget2ObjectList(
            @RequestParam(required = false) String resumeSeq,
            @RequestParam(required = false) String evsType,
            @RequestParam(required = false) String deptNo,
            @RequestParam(required = false) List<String> evsGroups,
            @RequestParam(defaultValue = "1") int draw,
            @RequestParam(defaultValue = "0") int start,
            @RequestParam(defaultValue = "50") int length) {
        EvsAffirmTarget2Dto params = new EvsAffirmTarget2Dto();
        params.setResumeSeq(resumeSeq);
        params.setEvsType(evsType);
        params.setSearchDeptNo(deptNo);
        params.setEvsGroups(evsGroups);
        params.setAffirmLevel("2");
        params.setDraw(draw);
        params.setStart(start);
        params.setLength(length);
        return ResponseEntity.ok(evsAffirmTarget2Service.getObjectList(params));
    }

    @GetMapping("/api/affirmTarget2/gradeSummary")
    @ResponseBody
    public ResponseEntity<List<Map<String, Object>>> getAffirmTarget2GradeSummary(
            @RequestParam(required = false) String resumeSeq) {
        EvsAffirmTarget2Dto params = new EvsAffirmTarget2Dto();
        params.setResumeSeq(resumeSeq);
        params.setAffirmLevel("2");
        return ResponseEntity.ok(evsAffirmTarget2Service.getGradeSummary(params));
    }

    @GetMapping("/api/affirmTarget2/standardRate")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> getAffirmTarget2StandardRate(
            @RequestParam(required = false) String resumeSeq) {
        EvsResultDto params = new EvsResultDto();
        params.setResumeSeq(resumeSeq);
        return ResponseEntity.ok(evsResultService.getStandardRate(params));
    }

    @PostMapping("/api/affirmTarget2/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> saveAffirmTarget2(@RequestBody EvsAffirmTarget2Dto dto) {
        try {
            dto.setAffirmLevel("2");
            evsAffirmTarget2Service.saveBatch(dto);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true));
        } catch (Exception e) {
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "message", e.getMessage()));
        }
    }

    @PostMapping("/api/affirmTarget2/execute")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> executeAffirmTarget2(@RequestBody EvsAffirmTarget2Dto dto) {
        try {
            dto.setAffirmLevel("2");
            evsAffirmTarget2Service.executeActivity(dto);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true));
        } catch (Exception e) {
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "message", e.getMessage()));
        }
    }

    /** Sao chép cấp đánh giá (copyEvsGrade bản cũ - nút trên viewAffirmTarget2 / viewAffirmTarget2Ability). */
    @PostMapping("/api/affirmTarget2/copyGrade")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> copyAffirmTarget2Grade(@RequestBody EvsAffirmTarget2Dto dto) {
        try {
            evsAffirmTarget2Service.copyEvsGrade(dto.getResumeSeq());
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true, "messageKey", "pa.salary.canShu.caozuo_success"));
        } catch (Exception e) {
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "messageKey", "pa.salary.canShu.caozuo_fail",
                    "message", e.getMessage()));
        }
    }

    @GetMapping("/api/affirmTarget2/objectInfo")
    @ResponseBody
    public ResponseEntity<EvsPersonalTargetDto> getAffirmTarget2ObjectInfo(
            @RequestParam String evsObjectSeq) {
        return ResponseEntity.ok(evsAffirmTarget2Service.getObjectInfoBySeq(evsObjectSeq));
    }

    @GetMapping("/api/affirmTarget2/itemList")
    @ResponseBody
    public ResponseEntity<List<EvsItemSstDto>> getAffirmTarget2ItemList(
            @RequestParam String evsObjectSeq) {
        return ResponseEntity.ok(evsAffirmTarget2Service.getItemList(evsObjectSeq));
    }

    @PostMapping("/api/affirmTarget2/saveDetail")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> saveAffirmTarget2Detail(@RequestBody EvsAffirmTarget2Dto dto) {
        try {
            dto.setAffirmLevel("2");
            evsAffirmTarget2Service.saveDetail(dto);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true));
        } catch (Exception e) {
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "message", e.getMessage()));
        }
    }

    @PostMapping("/api/affirmTarget2/confirmDetail")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> confirmAffirmTarget2Detail(@RequestBody EvsAffirmTarget2Dto dto) {
        try {
            dto.setAffirmLevel("2");
            evsAffirmTarget2Service.confirmDetail(dto);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true));
        } catch (Exception e) {
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "message", e.getMessage()));
        }
    }

    @PostMapping("/api/affirmTarget2/rejectDetail")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> rejectAffirmTarget2Detail(@RequestBody EvsAffirmTarget2Dto dto) {
        try {
            evsAffirmTarget2Service.rejectDetail(dto);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true));
        } catch (Exception e) {
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "message", e.getMessage()));
        }
    }

    // ── Lịch sử kết quả đánh giá nhân viên (EVS_OBJECT) ──────────────────────

    @GetMapping("/viewEvsResultEmp")
    public String viewEvsResultEmp(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/api/evsResultEmp/list")
    @ResponseBody
    public ResponseEntity<List<EvsResultEmpDto>> getEvsResultEmpList() {
        return ResponseEntity.ok(evsResultEmpService.getList(new EvsResultEmpDto()));
    }

    @GetMapping("/api/confirmTarget1/objectList")
    @ResponseBody
    public ResponseEntity<DataTablesResponse<EvsConfirmTarget1Dto>> getConfirmTarget1ObjectList(
            @RequestParam(required = false) String resumeSeq,
            @RequestParam(required = false) String evsType,
            @RequestParam(defaultValue = "1") String affirmLevel,
            @RequestParam(required = false) String evsDepts,
            @RequestParam(required = false) String evsGroups,
            @RequestParam(defaultValue = "1") int draw,
            @RequestParam(defaultValue = "0") int start,
            @RequestParam(defaultValue = "50") int length) {
        EvsConfirmTarget1Dto params = new EvsConfirmTarget1Dto();
        params.setResumeSeq(resumeSeq);
        params.setEvsType(evsType);
        params.setEvsDepts(evsDepts);
        params.setEvsGroups(evsGroups);
        params.setAffirmLevel(affirmLevel == null || affirmLevel.isEmpty() ? "1" : affirmLevel);
        params.setDraw(draw);
        params.setStart(start);
        params.setLength(length);
        return ResponseEntity.ok(evsConfirmTarget1Service.getObjectList(params));
    }

    @GetMapping("/api/confirmTarget1/objectInfo")
    @ResponseBody
    public ResponseEntity<EvsPersonalTargetDto> getConfirmTarget1ObjectInfo(
            @RequestParam String evsObjectSeq) {
        return ResponseEntity.ok(evsConfirmTarget1Service.getObjectInfoBySeq(evsObjectSeq));
    }

    @PostMapping("/api/confirmTarget1/confirm")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> confirmTarget1(@RequestBody EvsConfirmTarget1Dto dto) {
        try {
            evsConfirmTarget1Service.confirm(dto);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true));
        } catch (Exception e) {
            return ResponseEntity.ok(CollectionUtil.mapOf("success", false, "message", e.getMessage()));
        }
    }
}
