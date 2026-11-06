package com.ait.pa.salary.controller;

import com.ait.util.CollectionUtil;
import com.ait.exception.BusinessException;

import com.ait.pa.salary.dto.PaInputItemDataBatchRequest;
import com.ait.pa.salary.dto.PaInputItemDataDto;
import com.ait.pa.salary.dto.PaParamDataTempDto;
import com.ait.pa.salary.service.PaInputItemDataService;
import com.ait.sy.sys.dto.DataTablesResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import javax.servlet.http.HttpServletResponse;

@Controller
@RequestMapping("/pa/salary")
public class PaInputItemDataController {

    private static final Logger log = LoggerFactory.getLogger(PaInputItemDataController.class);

    @Autowired
    private PaInputItemDataService paInputItemDataService;

    @Autowired
    private com.ait.util.AngularIndexService angularIndexService;

    @GetMapping("/viewPaInputItemData")
    public String viewPaInputItemData(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/inputItemData/api/itemList")
    @ResponseBody
    public ResponseEntity<?> getParamItemList(
            @RequestParam(required = false) String itemType) {
        try {
            PaInputItemDataDto dto = new PaInputItemDataDto();
            dto.setItemType(itemType);
            return ResponseEntity.ok(paInputItemDataService.getParamItemList(dto));
        } catch (Exception e) {
            log.error("Lỗi khi lấy danh sách hạng mục tiêu chuẩn: {}", e.getMessage(), e);
            return ResponseEntity.internalServerError().body(CollectionUtil.mapOf("error", e.getMessage()));
        }
    }

    /**
     * Danh sách dữ liệu của hạng mục - port từ viewPaInputItemDataList() dự án cũ.
     * payMonth: tháng tiêu chuẩn dạng yyyyMM (trống = không lọc).
     * Hạng mục theo nhân viên lọc thêm empSearch/remarkSearch/deptNo/codeNo(chức vụ);
     * hạng mục khác lọc codeNo theo FIELD1_VALUE.
     */
    @GetMapping("/inputItemData/api/list")
    @ResponseBody
    public ResponseEntity<?> getList(
            @RequestParam(required = false) String paramNo,
            @RequestParam(required = false) String payMonth,
            @RequestParam(required = false) String empSearch,
            @RequestParam(required = false) String remarkSearch,
            @RequestParam(required = false) String deptNo,
            @RequestParam(required = false) String codeNo,
            @RequestParam(defaultValue = "1")  int draw,
            @RequestParam(defaultValue = "0")  int start,
            @RequestParam(defaultValue = "25") int length) {
        try {
            PaInputItemDataDto params = new PaInputItemDataDto();
            params.setParamNo(paramNo);
            params.setPayMonth(payMonth);
            params.setEmpSearch(empSearch);
            params.setRemarkSearch(remarkSearch);
            params.setDeptNo(deptNo);
            params.setCodeNo(codeNo);
            params.setDraw(draw);
            params.setStart(start);
            params.setLength(length > 0 ? length : 25);
            DataTablesResponse<PaInputItemDataDto> result = paInputItemDataService.getPagedParamDataList(params);
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            log.error("Lỗi khi lấy danh sách dữ liệu hạng mục paramNo={}: {}", paramNo, e.getMessage(), e);
            return ResponseEntity.internalServerError()
                    .body(new DataTablesResponse<>(draw, e.getMessage()));
        }
    }

    /** Giá trị phân biệt (field1/field2) cho popup thêm mới - port từ addPaInputItemDataView() dự án cũ. */
    @GetMapping("/inputItemData/api/distinctOptions")
    @ResponseBody
    public ResponseEntity<?> getDistinctOptions(@RequestParam String paramNo) {
        try {
            return ResponseEntity.ok(paInputItemDataService.getDistinctOptions(paramNo));
        } catch (Exception e) {
            log.error("Lỗi khi lấy giá trị phân biệt paramNo={}: {}", paramNo, e.getMessage(), e);
            return ResponseEntity.internalServerError().body(CollectionUtil.mapOf("error", e.getMessage()));
        }
    }

    /** Lưu hàng loạt các dòng đã tick - port từ updatePaInputItemDataInfo() dự án cũ. */
    @PostMapping("/inputItemData/api/batchUpdate")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> batchUpdate(@RequestBody PaInputItemDataBatchRequest req) {
        Map<String, Object> result = new HashMap<>();
        try {
            if (req.getParamNo() == null || req.getParamNo().isEmpty()) {
                return badRequest(result, "pa.inputItemData.selectItemFirst", "Vui lòng chọn hạng mục ở bên trái trước!");
            }
            if (req.getItems() == null || req.getItems().isEmpty()) {
                return badRequest(result, "alert.message.pa.insurance.pleaseInputDataFirst",
                        "Xin chọn dữ liệu hạng mục nhập tay trước khi lưu!");
            }
            // Ngày bắt đầu/kết thúc + chồng khoảng ngày được kiểm tra ở service (BusinessException).
            int count = paInputItemDataService.batchUpdateParamData(req.getParamNo(), req.getItems());
            result.put("success", true);
            result.put("count", count);
            result.put("messageKey", "alert.message.update_success");
            result.put("message", "Sửa thành công!");
            return ResponseEntity.ok(result);
        } catch (BusinessException e) {
            return badRequest(result, e.getErrorCode(), e.getUserMessage());
        } catch (Exception e) {
            log.error("Lỗi khi lưu hàng loạt dữ liệu hạng mục paramNo={}: {}", req.getParamNo(), e.getMessage(), e);
            result.put("success", false);
            result.put("messageKey", "alert.message.update_fail");
            result.put("message", "Sửa thất bại!");
            return ResponseEntity.internalServerError().body(result);
        }
    }

    /** Xóa hàng loạt / xóa 1 dòng - port từ deleteCheckPaInputItemData() + deletePaInputItemDataInfo() dự án cũ. */
    @PostMapping("/inputItemData/api/batchDelete")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> batchDelete(@RequestBody PaInputItemDataBatchRequest req) {
        Map<String, Object> result = new HashMap<>();
        try {
            if (req.getParamNo() == null || req.getParamNo().isEmpty()) {
                return badRequest(result, "pa.inputItemData.selectItemFirst", "Vui lòng chọn hạng mục ở bên trái trước!");
            }
            if (req.getParamDataNos() == null || req.getParamDataNos().isEmpty()) {
                return badRequest(result, "pa.inputItemData.selectRequired", "Vui lòng chọn ít nhất một bản ghi!");
            }
            int count = paInputItemDataService.batchDeleteParamData(req.getParamNo(), req.getParamDataNos());
            result.put("success", true);
            result.put("count", count);
            result.put("messageKey", "alert.message.delete_success");
            result.put("message", "Xóa thành công!");
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            log.error("Lỗi khi xóa hàng loạt dữ liệu hạng mục paramNo={}: {}", req.getParamNo(), e.getMessage(), e);
            result.put("success", false);
            result.put("messageKey", "alert.message.delete_fail");
            result.put("message", "Xóa thất bại!");
            return ResponseEntity.internalServerError().body(result);
        }
    }

    private ResponseEntity<Map<String, Object>> badRequest(Map<String, Object> result, String messageKey, String message) {
        result.put("success", false);
        result.put("messageKey", messageKey);
        result.put("message", message);
        return ResponseEntity.badRequest().body(result);
    }

    @GetMapping("/inputItemData/api/{paramDataNo}")
    @ResponseBody
    public ResponseEntity<?> getOne(@PathVariable Long paramDataNo) {
        try {
            PaInputItemDataDto dto = paInputItemDataService.getParamDataOne(paramDataNo);
            if (dto == null) return ResponseEntity.notFound().build();
            return ResponseEntity.ok(dto);
        } catch (Exception e) {
            log.error("Lỗi khi lấy dữ liệu tiêu chuẩn paramDataNo={}: {}", paramDataNo, e.getMessage(), e);
            return ResponseEntity.internalServerError().body(CollectionUtil.mapOf("error", e.getMessage()));
        }
    }

    @PostMapping("/inputItemData/api/insert")
    @ResponseBody
    public ResponseEntity<?> insert(@RequestBody PaInputItemDataDto dto) {
        try {
            if (dto.getParamNo() == null || dto.getParamNo().isEmpty()) {
                return ResponseEntity.badRequest().body(CollectionUtil.mapOf("error", "Chưa chọn hạng mục tiêu chuẩn!"));
            }
            PaInputItemDataDto info = paInputItemDataService.getParamItemInfo(dto.getParamNo());
            if (info == null) {
                return ResponseEntity.badRequest().body(CollectionUtil.mapOf("error", "Không tìm thấy hạng mục!"));
            }
            if ("PERSON_ID".equals(info.getDistinctField())) {
                if (dto.getPersonId() == null || dto.getPersonId().isEmpty()) {
                    return ResponseEntity.badRequest().body(CollectionUtil.mapOf("error", "Vui lòng nhập mã nhân viên!"));
                }
            } else if (dto.getField1Value() == null || dto.getField1Value().isEmpty()) {
                return ResponseEntity.badRequest().body(CollectionUtil.mapOf("error", "Vui lòng chọn " + info.getDistinctFieldName() + "!"));
            }
            if (dto.getReturnValue() == null || dto.getReturnValue().isEmpty()) {
                return ResponseEntity.badRequest().body(CollectionUtil.mapOf("error", "Vui lòng nhập giá trị!"));
            }
            paInputItemDataService.insertParamData(dto);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true, "message", "Thêm mới thành công"));
        } catch (BusinessException e) {
            return badRequest(new HashMap<>(), e.getErrorCode(), e.getUserMessage());
        } catch (Exception e) {
            log.error("Lỗi khi thêm mới dữ liệu tiêu chuẩn: {}", e.getMessage(), e);
            return ResponseEntity.internalServerError().body(CollectionUtil.mapOf("error", e.getMessage()));
        }
    }

    @PutMapping("/inputItemData/api/update")
    @ResponseBody
    public ResponseEntity<?> update(@RequestBody PaInputItemDataDto dto) {
        try {
            if (dto.getParamDataNo() == null) {
                return ResponseEntity.badRequest().body(CollectionUtil.mapOf("error", "Thiếu thông tin PARAM_DATA_NO!"));
            }
            if (dto.getReturnValue() == null || dto.getReturnValue().isEmpty()) {
                return ResponseEntity.badRequest().body(CollectionUtil.mapOf("error", "Vui lòng nhập giá trị!"));
            }
            paInputItemDataService.updateParamData(dto);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true, "message", "Cập nhật thành công"));
        } catch (BusinessException e) {
            return badRequest(new HashMap<>(), e.getErrorCode(), e.getUserMessage());
        } catch (Exception e) {
            log.error("Lỗi khi cập nhật dữ liệu tiêu chuẩn paramDataNo={}: {}", dto.getParamDataNo(), e.getMessage(), e);
            return ResponseEntity.internalServerError().body(CollectionUtil.mapOf("error", e.getMessage()));
        }
    }

    @DeleteMapping("/inputItemData/api/delete/{paramDataNo}")
    @ResponseBody
    public ResponseEntity<?> delete(@PathVariable Long paramDataNo) {
        try {
            paInputItemDataService.deleteParamData(paramDataNo);
            return ResponseEntity.ok(CollectionUtil.mapOf("success", true, "message", "Xóa thành công"));
        } catch (Exception e) {
            log.error("Lỗi khi xóa dữ liệu tiêu chuẩn paramDataNo={}: {}", paramDataNo, e.getMessage(), e);
            return ResponseEntity.internalServerError().body(CollectionUtil.mapOf("error", e.getMessage()));
        }
    }

    @GetMapping("/viewImportExcelTempPaParamList")
    public String viewImportExcelTempPaParamList(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @PostMapping("/inputItemData/api/importExcel")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> importExcel(
            @RequestParam("paramNo") String paramNo,
            @RequestParam("file") MultipartFile file) {
        Map<String, Object> result = new HashMap<>();
        try {
            if (file == null || file.isEmpty()) {
                result.put("success", false);
                result.put("message", "Vui lòng chọn file Excel để import.");
                return ResponseEntity.badRequest().body(result);
            }
            String filename = file.getOriginalFilename();
            if (filename == null || (!filename.toLowerCase().endsWith(".xlsx") && !filename.toLowerCase().endsWith(".xls"))) {
                result.put("success", false);
                result.put("message", "Chỉ hỗ trợ file Excel .xlsx hoặc .xls.");
                return ResponseEntity.badRequest().body(result);
            }
            if (paramNo == null || paramNo.trim().isEmpty()) {
                result.put("success", false);
                result.put("message", "Vui lòng chọn hạng mục tiêu chuẩn trước khi import.");
                return ResponseEntity.badRequest().body(result);
            }

            List<String> errors = paInputItemDataService.importParamDataExcel(paramNo, file);
            if (errors.isEmpty()) {
                result.put("success", true);
                result.put("message", "Import thành công!");
            } else {
                result.put("success", false);
                result.put("errors", errors);
                result.put("message", "Import hoàn tất nhưng có " + errors.size() + " lỗi.");
            }
        } catch (Exception e) {
            log.error("Lỗi khi import Excel PA_PARAM_DATA_TEMP, paramNo={}: {}", paramNo, e.getMessage(), e);
            result.put("success", false);
            result.put("message", "Lỗi hệ thống khi xử lý file import.");
        }
        return ResponseEntity.ok(result);
    }

    @GetMapping("/inputItemData/api/importTemp/list")
    @ResponseBody
    public ResponseEntity<List<PaParamDataTempDto>> getImportTempList(
            @RequestParam(required = false) String errorOnly) {
        try {
            PaParamDataTempDto dto = new PaParamDataTempDto();
            dto.setErrorOnly(errorOnly);
            return ResponseEntity.ok(paInputItemDataService.getParamDataTempList(dto));
        } catch (Exception e) {
            log.error("Lỗi khi lấy danh sách PA_PARAM_DATA_TEMP: {}", e.getMessage(), e);
            return ResponseEntity.internalServerError().build();
        }
    }

    @PostMapping("/inputItemData/api/importTemp/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> saveImportTemp(
            @RequestParam(required = false) String paramNo) {
        Map<String, Object> response = new HashMap<>();
        try {
            String message = paInputItemDataService.saveParamDataTemp(paramNo);
            if (message != null && !message.trim().isEmpty()) {
                response.put("success", false);
                response.put("error", message);
            } else {
                response.put("success", true);
                response.put("message", "Lưu thành công");
            }
        } catch (Exception e) {
            log.error("Lỗi khi lưu PA_PARAM_DATA_TEMP sang chính thức, paramNo={}: {}", paramNo, e.getMessage(), e);
            response.put("success", false);
            response.put("error", e.getMessage() != null ? e.getMessage() : "Lỗi hệ thống khi lưu dữ liệu.");
        }
        return ResponseEntity.ok(response);
    }
}
