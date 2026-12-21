package com.ait.ess.viewDept.controller;

import com.ait.ess.viewDept.dto.ArPersonalListDetailDto;
import com.ait.ess.viewDept.dto.ArPersonalListDto;
import com.ait.ess.viewDept.dto.ArPersonalSelfDetailDto;
import com.ait.ess.viewDept.dto.ArPersonalSelfSumDto;
import com.ait.ess.viewDept.dto.OtApplyPersonalSelfSumDto;
import com.ait.ess.viewDept.dto.ArPersonalSelfDto;
import com.ait.ess.viewDept.dto.EssEntryInfoListDto;
import com.ait.ess.viewDept.dto.ManageCountInfoEmpDto;
import com.ait.ess.viewDept.dto.ManageCountInfoSummaryDto;
import com.ait.ess.viewDept.dto.MonthCountInfoDtos;
import com.ait.ess.viewDept.dto.ManageEvsResultEmpDto;
import com.ait.ess.viewDept.dto.DeptPersonInfoDto;
import com.ait.ess.viewDept.dto.DeptPersonalInfoManageDto;
import com.ait.ess.viewDept.dto.ManageEmpPositionEmpInfoDto;
import com.ait.ess.viewDept.dto.ManageEmpPositionInfoDto;
import com.ait.ess.viewDept.dto.ManageEmpPositionInsideDto;
import com.ait.ess.viewDept.dto.OtApplyPersonalSelfDetailDto;
import com.ait.ess.viewDept.dto.PersonalInfoEssDtos;
import com.ait.ess.viewDept.dto.OtApplyPersonalSelfDto;
import com.ait.ess.viewDept.dto.YearUseLeaveUsageDto;
import com.ait.ess.viewDept.dto.YearUseVacationDto;
import com.ait.ess.empinfo.dto.EssPersonalInfoDto;
import com.ait.ess.empinfo.dto.HrAddressMattersApplyDto;
import com.ait.ess.empinfo.dto.HrEducationApplyDto;
import com.ait.ess.empinfo.dto.HrEmergencyAddressApplyDto;
import com.ait.ess.empinfo.dto.HrFamilyApplyDto;
import com.ait.ess.empinfo.dto.HrPersonalInfoApplyDto;
import com.ait.ess.empinfo.service.EssPersonalInfoService;
import com.ait.ess.viewDept.service.ArPersonalListService;
import com.ait.ess.viewDept.service.PersonalInfoEssService;
import com.ait.ess.viewDept.service.ArPersonalSelfService;
import com.ait.ess.viewDept.service.EssEntryInfoListService;
import com.ait.ess.viewDept.service.ManageCountInfoService;
import com.ait.ess.viewDept.service.MonthCountInfoService;
import com.ait.ess.viewDept.service.ManageEvsResultEmpService;
import com.ait.ess.viewDept.service.ManageEmpPositionInfoService;
import com.ait.ess.viewDept.service.OtApplyPersonalSelfService;
import com.ait.ess.viewDept.service.WeeklyHrReportService;
import com.ait.ess.viewDept.service.YearUseInfoService;
import com.ait.evs.manage.dto.EvsObjectDto;
import com.ait.evs.manage.service.EvsObjectService;
import com.ait.hrm.contract.model.HrContract;
import com.ait.hrm.contract.service.HrContractService;
import com.ait.hrm.empinfo.mapper.HrSpecialMatterMapper;
import com.ait.hrm.empinfo.model.HrAddressMatters;
import com.ait.hrm.empinfo.model.HrEducation;
import com.ait.hrm.empinfo.model.HrEmergencyAddress;
import com.ait.hrm.empinfo.model.HrFamily;
import com.ait.hrm.empinfo.model.HrPunishment;
import com.ait.hrm.empinfo.model.HrQualification;
import com.ait.hrm.empinfo.model.HrReward;
import com.ait.hrm.empinfo.model.HrSpecialMatter;
import com.ait.hrm.empinfo.model.HrWorkExperience;
import com.ait.hrm.empinfo.service.HrEducationService;
import com.ait.hrm.empinfo.service.HrPunishmentService;
import com.ait.hrm.empinfo.service.HrQualificationService;
import com.ait.hrm.empinfo.service.HrRewardService;
import com.ait.hrm.empinfo.service.HrSpecialMatterService;
import com.ait.hrm.empinfo.service.HrWorkExperienceService;
import com.ait.sy.sys.dto.DataTablesResponse;
import com.ait.util.AngularIndexService;
import com.ait.util.excel.ExcelTemplateEngine;
import org.apache.poi.ss.usermodel.Workbook;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseBody;

import javax.servlet.http.HttpServletResponse;
import javax.servlet.http.HttpSession;

import java.io.IOException;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Callable;

@Controller
@RequestMapping("/ess/viewDept")
public class EssViewDeptController {

    private static final Logger log = LoggerFactory.getLogger(EssViewDeptController.class);

    @Autowired
    private ManageEmpPositionInfoService service;

    @Autowired
    private AngularIndexService angularIndexService;

    @Autowired
    private EssPersonalInfoService essPersonalInfoService;

    @Autowired
    private PersonalInfoEssService personalInfoEssService;

    @Autowired
    private HrEducationService hrEducationService;

    @Autowired
    private HrSpecialMatterService hrSpecialMatterService;

    @Autowired
    private HrSpecialMatterMapper hrSpecialMatterMapper;

    @Autowired
    private ManageEvsResultEmpService manageEvsResultEmpService;

    @Autowired
    private ArPersonalSelfService arPersonalSelfService;

    @Autowired
    private OtApplyPersonalSelfService otApplyPersonalSelfService;

    @Autowired
    private YearUseInfoService yearUseInfoService;

    @Autowired
    private ArPersonalListService arPersonalListService;

    @Autowired
    private EssEntryInfoListService essEntryInfoListService;

    @Autowired
    private ManageCountInfoService manageCountInfoService;

    @Autowired
    private MonthCountInfoService monthCountInfoService;

    @Autowired
    private WeeklyHrReportService weeklyHrReportService;

    @Autowired
    private HrContractService hrContractService;

    @Autowired
    private HrWorkExperienceService hrWorkExperienceService;

    @Autowired
    private HrQualificationService hrQualificationService;

    @Autowired
    private HrRewardService hrRewardService;

    @Autowired
    private HrPunishmentService hrPunishmentService;

    @Autowired
    private EvsObjectService evsObjectService;

    @GetMapping("/viewEmpCalendar")
    public String viewEmpCalendar(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    /**
     * Danh sach chuc vu nhan vien theo phong ban - gio do Angular phuc vu
     * thay Thymeleaf (xem AngularIndexService), tuong tu HomeController#dashboard.
     */
    @GetMapping("/ManageEmpPositionInfoList")
    public String viewManageEmpPositionInfoList(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/viewDeptPersonalInfoManageList")
    public String viewDeptPersonalInfoManageList(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    /**
     * ManageCountInfoList/viewArPersonalSelfList/viewOtApplyPersonalSelfList/yearUseInfo/
     * viewArPersonalList - gio do Angular phuc vu thay Thymeleaf (xem AngularIndexService),
     * tuong tu EssViewDeptController#viewManageEmpPositionInfoList.
     */

    @GetMapping("/viewManageEvsResultEmpList")
    public String viewManageEvsResultEmpList(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    /**
     * Danh sách nhân viên phòng ban (ManageEmpPositionInfoList) - port viewDeptPerCtroller#viewManageEmpPositionInfoList.
     * Ngày truyền dạng yyyy/MM/dd như WdatePicker bản cũ.
     */
    @GetMapping("/api/manageEmpPositionInfo/list")
    @ResponseBody
    public ResponseEntity<List<ManageEmpPositionInfoDto>> getManageEmpPositionInfoList(
            @RequestParam(required = false) String deptNo,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String empTypeCode,
            @RequestParam(required = false) String empOffice,
            @RequestParam(required = false) String dateFromStarted,
            @RequestParam(required = false) String dateToStarted,
            @RequestParam(required = false) String atTheDate,
            @RequestParam(required = false) String nationalityCode) {
        ManageEmpPositionInfoDto params = new ManageEmpPositionInfoDto();
        params.setDeptNo(deptNo);
        params.setKeyword(trimToNull(keyword));
        params.setEmpTypeCode(empTypeCode);
        params.setEmpOffice(empOffice);
        params.setDateFromStarted(dateFromStarted);
        params.setDateToStarted(dateToStarted);
        params.setAtTheDate(atTheDate);
        params.setNationalityCode(nationalityCode);
        return ResponseEntity.ok(service.getList(params));
    }

    /**
     * Xuất Excel danh sách trên - port /disc/autoExcel/exportLOtImportExcel?SQL_SEQMEAN=143|357|362.
     * Điều kiện lọc giống API list (Spring bind query string vào DTO).
     */
    @GetMapping("/api/manageEmpPositionInfo/export")
    public ResponseEntity<byte[]> exportManageEmpPositionInfoList(@RequestParam String template,
            ManageEmpPositionInfoDto params) {
        params.setKeyword(trimToNull(params.getKeyword()));
        return exportXlsx("ManageEmpPositionInfoList_" + template, () -> service.exportExcel(template, params));
    }

    /**
     * Xuất Excel thẻ nhân sự phòng ban (kèm ảnh) - port /disc/autoExcel/exportLOtImportExcel?SQL_SEQMEAN=141|321.
     */
    @GetMapping("/api/deptPersonalInfoManage/export")
    public ResponseEntity<byte[]> exportDeptPersonalInfoManageList(@RequestParam String template,
            ManageEmpPositionInfoDto params) {
        params.setKeyword(trimToNull(params.getKeyword()));
        return exportXlsx("DeptPersonalInfo_" + template, () -> service.exportDeptPersonalInfo(template, params));
    }

    /** Trả file .xlsx; tham số sai -> 400, lỗi khác -> 500 (frontend hiện thông báo). */
    private static ResponseEntity<byte[]> exportXlsx(String fileName, Callable<byte[]> exporter) {
        try {
            byte[] bytes = exporter.call();
            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_DISPOSITION, ExcelTemplateEngine.contentDisposition(fileName))
                    .contentType(MediaType.parseMediaType(ExcelTemplateEngine.XLSX_CONTENT_TYPE))
                    .body(bytes);
        } catch (IllegalArgumentException e) {
            log.warn("Yeu cau xuat Excel {} khong hop le: {}", fileName, e.getMessage());
            return ResponseEntity.badRequest().build();
        } catch (Exception e) {
            log.error("Loi xuat Excel {}", fileName, e);
            return ResponseEntity.internalServerError().build();
        }
    }

    /** Thông tin nhân sự phòng ban dạng thẻ (viewDeptPersonalInfoManageList) - port viewDeptPerCtroller#viewDeptPersonalInfoManageList. */
    @GetMapping("/api/deptPersonalInfoManage/list")
    @ResponseBody
    public ResponseEntity<List<DeptPersonalInfoManageDto>> getDeptPersonalInfoManageList(
            @RequestParam(required = false) String deptNo,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String empTypeCode,
            @RequestParam(required = false) String empOffice,
            @RequestParam(required = false) String nationalityCode) {
        ManageEmpPositionInfoDto params = new ManageEmpPositionInfoDto();
        params.setDeptNo(deptNo);
        params.setKeyword(trimToNull(keyword));
        params.setEmpTypeCode(empTypeCode);
        params.setEmpOffice(empOffice);
        params.setNationalityCode(nationalityCode);
        return ResponseEntity.ok(service.getDeptPersonalInfoList(params));
    }

    /** Đầu popup quá trình điều động (ManageEmpPositionSinglList bản cũ). */
    @GetMapping("/api/manageEmpPositionInfo/empInfo")
    @ResponseBody
    public ResponseEntity<ManageEmpPositionEmpInfoDto> getManageEmpPositionEmpInfo(@RequestParam String personId) {
        return ResponseEntity.ok(service.getEmpInfo(personId));
    }

    /** Popup thông tin nhân sự theo EMPID (viewDeptPerCtroller#viewDeptPersonalInfo bản cũ). */
    @GetMapping("/api/deptPersonInfo")
    @ResponseBody
    public ResponseEntity<DeptPersonInfoDto> getDeptPersonInfo(@RequestParam String empId) {
        return ResponseEntity.ok(service.getDeptPersonInfo(empId));
    }

    private static String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    @GetMapping("/api/manageEvsResultEmp/list")
    @ResponseBody
    public ResponseEntity<List<ManageEvsResultEmpDto>> getManageEvsResultEmpList(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String deptNo,
            @RequestParam(required = false) String year,
            @RequestParam(required = false) String empOffice) {
        ManageEvsResultEmpDto params = new ManageEvsResultEmpDto();
        params.setKeyword(keyword);
        params.setDeptNo(deptNo);
        params.setYear(year);
        params.setEmpOffice(empOffice);
        return ResponseEntity.ok(manageEvsResultEmpService.getList(params));
    }

    @GetMapping("/api/manageEmpPositionInfo/insideExperience")
    @ResponseBody
    public ResponseEntity<List<ManageEmpPositionInsideDto>> getInsideExperienceList(
            @RequestParam String personId) {
        return ResponseEntity.ok(service.getInsideExperienceList(personId));
    }

    @GetMapping("/viewArPersonalSelfList")
    public String viewArPersonalSelfList(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/api/arPersonalSelf/items")
    @ResponseBody
    public ResponseEntity<List<ArPersonalSelfDto>> getArPersonalSelfItems() {
        return ResponseEntity.ok(arPersonalSelfService.getItemList());
    }

    @GetMapping("/api/arPersonalSelf/summary")
    @ResponseBody
    public ResponseEntity<List<ArPersonalSelfDto>> getArPersonalSelfSummary(
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate) {
        ArPersonalSelfDto params = new ArPersonalSelfDto();
        params.setStartDate(startDate);
        params.setEndDate(endDate);
        return ResponseEntity.ok(arPersonalSelfService.getSummaryList(params));
    }

    /** Port viewDeptPerCtroller#viewArPersonalSelfList (bảng cột cố định) dự án cũ. */
    @GetMapping("/api/arPersonalSelf/summaryFixed")
    @ResponseBody
    public ResponseEntity<List<ArPersonalSelfSumDto>> getArPersonalSelfSummaryFixed(
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate) {
        ArPersonalSelfSumDto params = new ArPersonalSelfSumDto();
        params.setStartDate(startDate);
        params.setEndDate(endDate);
        return ResponseEntity.ok(arPersonalSelfService.getSummaryFixed(params));
    }

    /** Chi tiết (port viewArPersonalSingleList) - SQL luôn lọc theo người đăng nhập, bỏ qua personId gửi lên. */
    @GetMapping("/api/arPersonalSelf/detail")
    @ResponseBody
    public ResponseEntity<List<ArPersonalSelfDetailDto>> getArPersonalSelfDetail(
            @RequestParam(required = false) String personId,
            @RequestParam String itemNo,
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate) {
        ArPersonalSelfDetailDto params = new ArPersonalSelfDetailDto();
        params.setPersonId(personId);
        params.setItemNo(itemNo);
        params.setStartDate(startDate);
        params.setEndDate(endDate);
        return ResponseEntity.ok(arPersonalSelfService.getDetailList(params));
    }

    @GetMapping("/viewOtApplyPersonalSelfList")
    public String viewOtApplyPersonalSelfList(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/api/otApplyPersonalSelf/items")
    @ResponseBody
    public ResponseEntity<List<OtApplyPersonalSelfDto>> getOtApplyPersonalSelfItems() {
        return ResponseEntity.ok(otApplyPersonalSelfService.getItemList());
    }

    @GetMapping("/api/otApplyPersonalSelf/summary")
    @ResponseBody
    public ResponseEntity<List<OtApplyPersonalSelfDto>> getOtApplyPersonalSelfSummary(
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate) {
        OtApplyPersonalSelfDto params = new OtApplyPersonalSelfDto();
        params.setStartDate(startDate);
        params.setEndDate(endDate);
        return ResponseEntity.ok(otApplyPersonalSelfService.getSummaryList(params));
    }

    /** Port viewDeptPerCtroller#viewOtApplyPersonalSelfList dự án cũ (5 cột tổng giờ tăng ca). */
    @GetMapping("/api/otApplyPersonalSelf/summaryFixed")
    @ResponseBody
    public ResponseEntity<List<OtApplyPersonalSelfSumDto>> getOtApplyPersonalSelfSummaryFixed(
            @RequestParam String startDate,
            @RequestParam String endDate) {
        OtApplyPersonalSelfSumDto params = new OtApplyPersonalSelfSumDto();
        params.setStartDate(startDate);
        params.setEndDate(endDate);
        return ResponseEntity.ok(otApplyPersonalSelfService.getSummaryFixed(params));
    }

    /** Port viewOtApplySingleList: itemNo có thể là danh sách "a,b,c"; SQL luôn lọc theo người đăng nhập. */
    @GetMapping("/api/otApplyPersonalSelf/detail")
    @ResponseBody
    public ResponseEntity<List<OtApplyPersonalSelfDetailDto>> getOtApplyPersonalSelfDetail(
            @RequestParam(required = false) String personId,
            @RequestParam String itemNo,
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate) {
        OtApplyPersonalSelfDetailDto params = new OtApplyPersonalSelfDetailDto();
        params.setItemNo(itemNo);
        java.util.List<String> itemNos = new java.util.ArrayList<>();
        for (String no : itemNo.split(",")) {
            if (!no.trim().isEmpty()) {
                itemNos.add(no.trim());
            }
        }
        params.setItemNos(itemNos);
        params.setStartDate(startDate);
        params.setEndDate(endDate);
        return ResponseEntity.ok(otApplyPersonalSelfService.getDetailList(params));
    }

    @GetMapping("/yearUseInfo")
    public String viewYearUseInfo(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/api/yearUseInfo/vacationRows")
    @ResponseBody
    public ResponseEntity<List<YearUseVacationDto>> getYearUseVacationRows(
            @RequestParam(required = false) String year) {
        return ResponseEntity.ok(yearUseInfoService.getVacationRows(year));
    }

    @GetMapping("/api/yearUseInfo/leaveUsage")
    @ResponseBody
    public ResponseEntity<List<YearUseLeaveUsageDto>> getYearUseLeaveUsage(
            @RequestParam(required = false) String year) {
        return ResponseEntity.ok(yearUseInfoService.getLeaveUsageList(year));
    }

    @GetMapping("/viewArPersonalList")
    public String viewArPersonalList(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/viewOtApplyPersonalList")
    public String viewOtApplyPersonalList(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/api/arPersonalList/items")
    @ResponseBody
    public ResponseEntity<List<ArPersonalListDto>> getArPersonalListItems(@RequestParam(required = false) String itemGroup) {
        ArPersonalListDto params = new ArPersonalListDto();
        params.setItemGroup(itemGroup);
        return ResponseEntity.ok(arPersonalListService.getItemList(params));
    }

    @GetMapping("/api/arPersonalList/detail")
    @ResponseBody
    public ResponseEntity<List<ArPersonalListDetailDto>> getArPersonalListDetail(
            @RequestParam String personId,
            @RequestParam String itemId,
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate) {
        ArPersonalListDetailDto params = new ArPersonalListDetailDto();
        params.setPersonId(personId);
        params.setItemId(itemId);
        params.setStartDate(startDate);
        params.setEndDate(endDate);
        return ResponseEntity.ok(arPersonalListService.getDetailList(params));
    }

    @GetMapping("/ManageCountInfoList")
    public String viewManageCountInfoList(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/api/manageCountInfo/summary")
    @ResponseBody
    public ResponseEntity<ManageCountInfoSummaryDto> getManageCountInfoSummary(ManageCountInfoEmpDto params) {
        // Màn hình ESS chỉ xem phòng ban được phân quyền - chặn client tự gửi allCompany=true.
        params.setAllCompany(false);
        return ResponseEntity.ok(manageCountInfoService.getSummary(params));
    }

    @GetMapping("/api/manageCountInfo/list")
    @ResponseBody
    public DataTablesResponse<ManageCountInfoEmpDto> getManageCountInfoList(ManageCountInfoEmpDto params) {
        params.setAllCompany(false);
        return manageCountInfoService.getPageList(params);
    }

    // ===== /ess/viewDept/monthCountInfoList: thống kê vào làm / nghỉ việc theo tháng =====
    // Gộp 2 trang cũ monthCountInfoList + monthResignCountInfoList (viewDeptPerCtroller).
    // Phạm vi dữ liệu giống ManageCountInfoList: phòng ban người đăng nhập phụ trách.

    @GetMapping("/monthCountInfoList")
    public String viewMonthCountInfoList(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/api/monthCountInfo/summary")
    @ResponseBody
    public ResponseEntity<?> getMonthCountInfoSummary(MonthCountInfoDtos.Filter filter) {
        // Màn hình ESS chỉ xem phòng ban được phân quyền - chặn client tự gửi allCompany=true.
        filter.setAllCompany(false);
        if (!MonthCountInfoDtos.isValidYear(filter.getYear())) {
            return mcilBadRequest("mcil.msg.invalidYear", "Năm không hợp lệ");
        }
        return ResponseEntity.ok(monthCountInfoService.getSummary(filter));
    }

    @GetMapping("/api/monthCountInfo/empList")
    @ResponseBody
    public ResponseEntity<?> getMonthCountInfoEmpList(MonthCountInfoDtos.Filter filter) {
        filter.setAllCompany(false);
        if (!MonthCountInfoDtos.isValidYear(filter.getYear())) {
            return mcilBadRequest("mcil.msg.invalidYear", "Năm không hợp lệ");
        }
        if (!MonthCountInfoDtos.isValidEmpQuery(filter)) {
            return mcilBadRequest("mcil.msg.invalidParam", "Tham số không hợp lệ");
        }
        return ResponseEntity.ok(monthCountInfoService.getEmpList(filter));
    }

    private static ResponseEntity<Map<String, Object>> mcilBadRequest(String messageKey, String message) {
        Map<String, Object> body = new HashMap<>();
        body.put("success", false);
        body.put("messageKey", messageKey);
        body.put("message", message);
        return ResponseEntity.badRequest().body(body);
    }

    @GetMapping("/viewEntryInfoList")
    public String viewEntryInfoList(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/api/entryInfoList/list")
    @ResponseBody
    public DataTablesResponse<EssEntryInfoListDto> getEntryInfoList(EssEntryInfoListDto dto) {
        return essEntryInfoListService.getPageList(dto);
    }

    @GetMapping("/api/empProfile/currentUser")
    @ResponseBody
    public ResponseEntity<Map<String, String>> getCurrentUserPersonId(HttpSession session) {
        String personId = session.getAttribute("adminID") != null ? session.getAttribute("adminID").toString() : "";
        Map<String, String> result = new HashMap<>();
        result.put("personId", personId);
        return ResponseEntity.ok(result);
    }

    @GetMapping("/api/empProfile/info")
    @ResponseBody
    public ResponseEntity<EssPersonalInfoDto> getEmpProfileInfo(@RequestParam String personId) {
        return ResponseEntity.ok(essPersonalInfoService.getMyInfo(personId));
    }

    @GetMapping("/api/empProfile/education")
    @ResponseBody
    public ResponseEntity<List<HrEducation>> getEmpProfileEducation(@RequestParam String personId) {
        return ResponseEntity.ok(hrEducationService.searchEducation(null, personId, null, null));
    }

    @GetMapping("/api/empProfile/address")
    @ResponseBody
    public ResponseEntity<List<HrAddressMatters>> getEmpProfileAddress(@RequestParam String personId) {
        return ResponseEntity.ok(essPersonalInfoService.getMyAddresses(personId));
    }

    @GetMapping("/api/empProfile/family")
    @ResponseBody
    public ResponseEntity<List<HrFamily>> getEmpProfileFamily(@RequestParam String personId) {
        return ResponseEntity.ok(essPersonalInfoService.getMyFamilies(personId));
    }

    @GetMapping("/api/empProfile/emergency")
    @ResponseBody
    public ResponseEntity<List<HrEmergencyAddress>> getEmpProfileEmergency(@RequestParam String personId) {
        return ResponseEntity.ok(essPersonalInfoService.getMyEmergencies(personId));
    }

    @GetMapping("/api/arPersonalList/summary")
    @ResponseBody
    public ResponseEntity<List<Map<String, Object>>> getArPersonalListSummary(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String deptNos,
            @RequestParam(required = false) String empTypeCode,
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate,
            @RequestParam(required = false) String itemGroup) {
        ArPersonalListDto params = new ArPersonalListDto();
        params.setKeyword(keyword);
        params.setDeptNos(deptNos);
        params.setEmpTypeCode(empTypeCode);
        params.setStartDate(startDate);
        params.setEndDate(endDate);
        params.setItemGroup(itemGroup);
        return ResponseEntity.ok(arPersonalListService.getSummaryList(params));
    }

    // ==================== Hồ sơ nhân viên (viewPersonalInfoEss) ====================

    /**
     * Mở giao diện Hồ sơ nhân viên (quản lý/HR xem hồ sơ của nhân viên khác) -
     * giờ do Angular phục vụ thay Thymeleaf (xem AngularIndexService), tương tự
     * EssViewDeptController#viewManageEmpPositionInfoList.
     */
    @GetMapping("/viewPersonalInfoEss")
    public String viewPersonalInfoEss(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    /**
     * API: Lấy thông tin hồ sơ. Nếu không truyền personId, mặc định lấy theo nhân viên đang đăng nhập
     * (PERSON_ID lưu trong session, tham chiếu từ SY_USER khi đăng nhập).
     */
    @GetMapping("/api/personalInfoEss/profile")
    @ResponseBody
    public ResponseEntity<EssPersonalInfoDto> getPersonalInfoEssProfile(
            @RequestParam(required = false) String personId, HttpSession session) {
        String pid = (personId != null && !personId.trim().isEmpty())
                ? personId
                : (String) session.getAttribute("adminID");
        return ResponseEntity.ok(essPersonalInfoService.getMyInfo(pid));
    }

    /**
     * API: Toàn bộ dữ liệu trang Hồ sơ tổng hợp (port viewDeptPerCtroller#getPersonalInfo dự án cũ).
     * Không truyền personId thì lấy theo nhân viên đang đăng nhập (giống bản cũ: PERSON_ID request hoặc adminID).
     */
    @GetMapping("/api/personalInfoEss/detail")
    @ResponseBody
    public ResponseEntity<PersonalInfoEssDtos.Detail> getPersonalInfoEssDetail(
            @RequestParam(required = false) String personId, HttpSession session) {
        String pid = trimToNull(personId);
        if (pid == null) {
            pid = (String) session.getAttribute("adminID");
        }
        return ResponseEntity.ok(personalInfoEssService.getDetail(pid));
    }

    @GetMapping("/api/personalInfoEss/contract")
    @ResponseBody
    public ResponseEntity<List<HrContract>> getPersonalInfoEssContract(@RequestParam String personId) {
        return ResponseEntity.ok(hrContractService.getContractsByPersonId(personId));
    }

    @GetMapping("/api/personalInfoEss/workExperience")
    @ResponseBody
    public ResponseEntity<List<HrWorkExperience>> getPersonalInfoEssWorkExperience(@RequestParam String personId) {
        return ResponseEntity.ok(hrWorkExperienceService.getByPersonId(personId));
    }

    @GetMapping("/api/personalInfoEss/qualification")
    @ResponseBody
    public ResponseEntity<List<HrQualification>> getPersonalInfoEssQualification(@RequestParam String personId) {
        return ResponseEntity.ok(hrQualificationService.getByPersonId(personId));
    }

    @GetMapping("/api/personalInfoEss/reward")
    @ResponseBody
    public ResponseEntity<List<HrReward>> getPersonalInfoEssReward(@RequestParam String personId) {
        return ResponseEntity.ok(hrRewardService.getByPersonId(personId));
    }

    @GetMapping("/api/personalInfoEss/punishment")
    @ResponseBody
    public ResponseEntity<List<HrPunishment>> getPersonalInfoEssPunishment(@RequestParam String personId) {
        return ResponseEntity.ok(hrPunishmentService.getByPersonId(personId));
    }

    @GetMapping("/api/personalInfoEss/evsObject")
    @ResponseBody
    public ResponseEntity<List<EvsObjectDto>> getPersonalInfoEssEvsObject(@RequestParam String personId) {
        return ResponseEntity.ok(evsObjectService.getByPersonId(personId));
    }

    @GetMapping("/api/personalInfoEss/address")
    @ResponseBody
    public ResponseEntity<List<HrAddressMatters>> getPersonalInfoEssAddress(@RequestParam String personId) {
        return ResponseEntity.ok(essPersonalInfoService.getMyAddresses(personId));
    }

    @GetMapping("/api/personalInfoEss/family")
    @ResponseBody
    public ResponseEntity<List<HrFamily>> getPersonalInfoEssFamily(@RequestParam String personId) {
        return ResponseEntity.ok(essPersonalInfoService.getMyFamilies(personId));
    }

    @GetMapping("/api/personalInfoEss/emergency")
    @ResponseBody
    public ResponseEntity<List<HrEmergencyAddress>> getPersonalInfoEssEmergency(@RequestParam String personId) {
        return ResponseEntity.ok(essPersonalInfoService.getMyEmergencies(personId));
    }

    @GetMapping("/api/personalInfoEss/education")
    @ResponseBody
    public ResponseEntity<List<HrEducation>> getPersonalInfoEssEducation(@RequestParam String personId) {
        return ResponseEntity.ok(hrEducationService.searchEducation(null, personId, null, null));
    }

    @GetMapping("/api/personalInfoEss/specialMatter")
    @ResponseBody
    public ResponseEntity<List<HrSpecialMatter>> getPersonalInfoEssSpecialMatter(@RequestParam String personId) {
        return ResponseEntity.ok(hrSpecialMatterMapper.searchByPersonId(personId));
    }

    /**
     * API: Gửi yêu cầu thay đổi thông tin cá nhân của nhân viên được chọn (lưu vào HR_PERSONAL_INFO_APPLY, chờ duyệt)
     */
    @PostMapping("/api/personalInfoEss/savePersonal")
    @ResponseBody
    public ResponseEntity<?> savePersonalInfoEssPersonal(@RequestBody HrPersonalInfoApplyDto dto) {
        try {
            if (dto.getPersonId() == null || dto.getPersonId().trim().isEmpty()) {
                return ResponseEntity.badRequest().body(Collections.singletonMap("error", "Thiếu personId"));
            }
            String personNo = essPersonalInfoService.savePersonalApply(dto, null);
            return ResponseEntity.ok(Collections.singletonMap("applyNo", personNo));
        } catch (Exception e) {
            log.error("Lỗi gửi yêu cầu thay đổi thông tin cá nhân (viewDept) personId={}", dto.getPersonId(), e);
            return ResponseEntity.status(500).body(Collections.singletonMap("error", "Lỗi hệ thống"));
        }
    }

    /**
     * API: Gửi yêu cầu thêm mới/cập nhật địa chỉ (lưu vào HR_ADDRESS_MATTERS_APPLY, chờ duyệt)
     */
    @PostMapping("/api/personalInfoEss/saveAddress")
    @ResponseBody
    public ResponseEntity<?> savePersonalInfoEssAddress(@RequestBody HrAddressMattersApplyDto dto) {
        try {
            if (dto.getPersonId() == null || dto.getPersonId().trim().isEmpty()) {
                return ResponseEntity.badRequest().body(Collections.singletonMap("error", "Thiếu personId"));
            }
            String addressNo = essPersonalInfoService.saveAddressApply(dto, null);
            return ResponseEntity.ok(Collections.singletonMap("addressNo", addressNo));
        } catch (Exception e) {
            log.error("Lỗi lưu địa chỉ (viewDept) personId={}", dto.getPersonId(), e);
            return ResponseEntity.status(500).body(Collections.singletonMap("error", "Lỗi hệ thống"));
        }
    }

    /**
     * API: Gửi yêu cầu thêm mới/cập nhật thông tin gia đình (lưu vào HR_FAMILY_APPLY, chờ duyệt)
     */
    @PostMapping("/api/personalInfoEss/saveFamily")
    @ResponseBody
    public ResponseEntity<?> savePersonalInfoEssFamily(@RequestBody HrFamilyApplyDto dto) {
        try {
            if (dto.getPersonId() == null || dto.getPersonId().trim().isEmpty()) {
                return ResponseEntity.badRequest().body(Collections.singletonMap("error", "Thiếu personId"));
            }
            String applyNo = essPersonalInfoService.saveFamilyApply(dto, null);
            return ResponseEntity.ok(Collections.singletonMap("applyNo", applyNo));
        } catch (Exception e) {
            log.error("Lỗi lưu thông tin gia đình (viewDept) personId={}", dto.getPersonId(), e);
            return ResponseEntity.status(500).body(Collections.singletonMap("error", "Lỗi hệ thống"));
        }
    }

    /**
     * API: Gửi yêu cầu thêm mới/cập nhật người liên hệ khẩn cấp (lưu vào HR_EMERGENCY_ADDRESS_APPLY, chờ duyệt)
     */
    @PostMapping("/api/personalInfoEss/saveEmergency")
    @ResponseBody
    public ResponseEntity<?> savePersonalInfoEssEmergency(@RequestBody HrEmergencyAddressApplyDto dto) {
        try {
            if (dto.getPersonId() == null || dto.getPersonId().trim().isEmpty()) {
                return ResponseEntity.badRequest().body(Collections.singletonMap("error", "Thiếu personId"));
            }
            String applyNo = essPersonalInfoService.saveEmergencyApply(dto, null);
            return ResponseEntity.ok(Collections.singletonMap("applyNo", applyNo));
        } catch (Exception e) {
            log.error("Lỗi lưu liên hệ khẩn cấp (viewDept) personId={}", dto.getPersonId(), e);
            return ResponseEntity.status(500).body(Collections.singletonMap("error", "Lỗi hệ thống"));
        }
    }

    /**
     * API: Gửi yêu cầu thêm mới/cập nhật học vấn (lưu vào HR_EDUCATION_APPLY, chờ duyệt)
     */
    @PostMapping("/api/personalInfoEss/saveEducation")
    @ResponseBody
    public ResponseEntity<?> savePersonalInfoEssEducation(@RequestBody HrEducationApplyDto dto) {
        try {
            if (dto.getPersonId() == null || dto.getPersonId().trim().isEmpty()) {
                return ResponseEntity.badRequest().body(Collections.singletonMap("error", "Thiếu personId"));
            }
            String applyNo = essPersonalInfoService.saveEducationApply(dto, null);
            return ResponseEntity.ok(Collections.singletonMap("applyNo", applyNo));
        } catch (Exception e) {
            log.error("Lỗi lưu học vấn (viewDept) personId={}", dto.getPersonId(), e);
            return ResponseEntity.status(500).body(Collections.singletonMap("error", "Lỗi hệ thống"));
        }
    }

    /**
     * API: Thêm mới hạng mục đặc biệt. Ghi trực tiếp vào HR_SPECIAL_MATTER (không qua workflow duyệt
     * vì hệ thống chưa có bảng HR_SPECIAL_MATTER_APPLY).
     */
    @PostMapping("/api/personalInfoEss/saveSpecialMatter")
    @ResponseBody
    public ResponseEntity<?> savePersonalInfoEssSpecialMatter(@RequestBody HrSpecialMatter matter) {
        try {
            if (matter.getPersonId() == null || matter.getPersonId().trim().isEmpty()) {
                return ResponseEntity.badRequest().body(Collections.singletonMap("error", "Thiếu personId"));
            }
            matter.setActivity(1);
            boolean success = hrSpecialMatterService.addSpecialMatter(matter);
            if (success) {
                return ResponseEntity.ok(Collections.singletonMap("message", "Thêm mới thành công"));
            }
            return ResponseEntity.status(500).body(Collections.singletonMap("error", "Thêm mới thất bại"));
        } catch (Exception e) {
            log.error("Lỗi lưu hạng mục đặc biệt personId={}", matter.getPersonId(), e);
            return ResponseEntity.status(500).body(Collections.singletonMap("error", "Lỗi hệ thống"));
        }
    }
}
