package com.ait.sy.notice.controller;

import java.io.IOException;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import javax.servlet.http.HttpServletResponse;
import javax.validation.Valid;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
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
import org.springframework.web.multipart.MultipartFile;

import com.ait.exception.BusinessException;
import com.ait.exception.ValidationException;
import com.ait.sy.notice.dto.SyFeedbackComplaintDto;
import com.ait.sy.notice.dto.SyFeedbackComplaintSaveRequest;
import com.ait.sy.notice.dto.SyNoticeDto;
import com.ait.sy.notice.dto.SyNoticeSaveRequest;
import com.ait.sy.notice.dto.SyPersonalDataConfirmDto;
import com.ait.sy.notice.service.SyNoticeService;
import com.ait.util.AngularIndexService;

/**
 * Port NoticeManageCtroller (dự án cũ) - các trang:
 * <ul>
 *   <li>/sys/notice/viewNoticeInfo - danh sách thông báo (thêm/sửa/xóa, file đính kèm, xem chi tiết)</li>
 *   <li>/sys/notice/viewFeedbackComplaints - trung tâm góp ý/khiếu nại (giới thiệu + gửi góp ý)</li>
 *   <li>/sys/notice/viewFeedbackComplaintsList - danh sách góp ý/khiếu nại</li>
 *   <li>/sys/notice/viewPersonalDataConfirmList - danh sách xác nhận đồng ý xử lý dữ liệu cá nhân</li>
 * </ul>
 */
@Controller
@RequestMapping("/sys/notice")
public class SyNoticeController {

    private static final Logger log = LoggerFactory.getLogger(SyNoticeController.class);

    /** menuNo của menu ESS "Thông báo" - bản cũ chỉ lấy thông báo ACTIVITY = 1 (getNoticeInfo). */
    private static final String ESS_NOTICE_MENU_NO = "2505";

    @Autowired
    private SyNoticeService service;

    @Autowired
    private AngularIndexService angularIndexService;

    // ===================== View (giữ URL menu cũ) =====================

    @GetMapping("/viewNoticeInfo")
    public String viewNoticeInfo(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/viewFeedbackComplaints")
    public String viewFeedbackComplaints(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/viewFeedbackComplaintsList")
    public String viewFeedbackComplaintsList(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    @GetMapping("/viewPersonalDataConfirmList")
    public String viewPersonalDataConfirmList(HttpServletResponse response) throws IOException {
        angularIndexService.writeIndexHtml(response);
        return null;
    }

    // ===================== Thông báo =====================

    @GetMapping("/api/notice/list")
    @ResponseBody
    public ResponseEntity<List<SyNoticeDto>> getNoticeList(
            @RequestParam(required = false) String title,
            @RequestParam(required = false) String content,
            @RequestParam(required = false) String fromDate,
            @RequestParam(required = false) String toDate,
            @RequestParam(required = false) String menuNo) {
        boolean activeOnly = ESS_NOTICE_MENU_NO.equals(menuNo);
        return ResponseEntity.ok(service.getNoticeList(title, content, fromDate, toDate, activeOnly));
    }

    @GetMapping("/api/notice/detail")
    @ResponseBody
    public ResponseEntity<?> getNotice(@RequestParam("id") String id) {
        try {
            return ResponseEntity.ok(service.getNotice(id));
        } catch (BusinessException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(fail(e.getErrorCode(), e.getUserMessage()));
        }
    }

    @PostMapping("/api/notice/save")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> saveNotice(@Valid @RequestBody SyNoticeSaveRequest request) {
        boolean isNew = request.getId() == null || request.getId().trim().isEmpty();
        try {
            service.saveNotice(request);
            Map<String, Object> result = ok(isNew ? "alert.message.add_success" : "alert.message.update_success");
            result.put("id", request.getId());
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            log.error("Lỗi lưu thông báo id={}", request.getId(), e);
            return ResponseEntity.ok(fail(isNew ? "alert.message.add_fail" : "alert.message.update_fail", e.getMessage()));
        }
    }

    @PostMapping("/api/notice/delete")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> deleteNotices(@RequestBody List<String> ids) {
        if (ids == null || ids.isEmpty()) {
            return ResponseEntity.badRequest().body(fail("ar.alert.message.viewArAnnualStandard.choosedelete",
                    "Xin chọn thông tin trước khi xóa!"));
        }
        try {
            Map<String, Object> result = ok("alert.message.delete_success");
            result.put("deleted", service.deleteNotices(ids));
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            log.error("Lỗi xóa thông báo ids={}", ids, e);
            return ResponseEntity.ok(fail("alert.message.delete_fail", e.getMessage()));
        }
    }

    @PostMapping("/api/notice/files/upload")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> uploadNoticeFile(@RequestParam("id") String id,
                                                                @RequestParam("file") MultipartFile file) {
        try {
            service.uploadNoticeFile(id, file);
            return ResponseEntity.ok(ok("alert.message.save_success"));
        } catch (ValidationException e) {
            return ResponseEntity.badRequest().body(fail(e.getErrorCode(), e.getUserMessage()));
        } catch (BusinessException e) {
            return ResponseEntity.badRequest().body(fail(e.getErrorCode(), e.getUserMessage()));
        } catch (Exception e) {
            log.error("Lỗi upload file thông báo id={}", id, e);
            return ResponseEntity.ok(fail("alert.message.add_fail", e.getMessage()));
        }
    }

    @PostMapping("/api/notice/files/delete")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> deleteNoticeFiles(@RequestBody List<String> fileNos) {
        if (fileNos == null || fileNos.isEmpty()) {
            return ResponseEntity.badRequest().body(fail("js.upload.msg.firstSelectDelete", "Vui lòng chọn file cần xóa"));
        }
        try {
            service.deleteNoticeFiles(fileNos);
            return ResponseEntity.ok(ok("alert.message.delete_success"));
        } catch (Exception e) {
            log.error("Lỗi xóa file thông báo fileNos={}", fileNos, e);
            return ResponseEntity.ok(fail("alert.message.delete_fail", e.getMessage()));
        }
    }

    /** Mỗi lần bấm xem video đính kèm thì +1 lượt (NoticeManageCtroller#addViewVideoCount bản cũ). */
    @PostMapping("/api/notice/videoView")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> addVideoView() {
        try {
            service.addVideoView();
            return ResponseEntity.ok(ok("alert.message.save_success"));
        } catch (Exception e) {
            log.error("Lỗi ghi lượt xem video", e);
            return ResponseEntity.ok(fail("alert.message.add_fail", e.getMessage()));
        }
    }

    // ===================== Góp ý / khiếu nại =====================

    @PostMapping("/api/feedback/add")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> addFeedback(@Valid @RequestBody SyFeedbackComplaintSaveRequest request) {
        try {
            service.addFeedback(request);
            return ResponseEntity.ok(ok("alert.message.sys.notice.feedback.send_success"));
        } catch (Exception e) {
            log.error("Lỗi gửi góp ý/khiếu nại", e);
            return ResponseEntity.ok(fail("alert.message.sys.notice.feedback.send_fail", e.getMessage()));
        }
    }

    @GetMapping("/api/feedback/list")
    @ResponseBody
    public ResponseEntity<List<SyFeedbackComplaintDto>> getFeedbackList(
            @RequestParam(required = false) String title,
            @RequestParam(required = false) String feedbackType,
            @RequestParam(required = false) String fromDate,
            @RequestParam(required = false) String toDate) {
        return ResponseEntity.ok(service.getFeedbackList(title, feedbackType, fromDate, toDate));
    }

    @GetMapping("/api/feedback/detail")
    @ResponseBody
    public ResponseEntity<?> getFeedback(@RequestParam("id") String id) {
        try {
            return ResponseEntity.ok(service.getFeedback(id));
        } catch (BusinessException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(fail(e.getErrorCode(), e.getUserMessage()));
        }
    }

    // ===================== Xác nhận dữ liệu cá nhân =====================

    @GetMapping("/api/personalDataConfirm/list")
    @ResponseBody
    public ResponseEntity<List<SyPersonalDataConfirmDto>> getPersonalDataConfirmList(
            @RequestParam(required = false) String key,
            @RequestParam(required = false) String fromDate,
            @RequestParam(required = false) String toDate) {
        return ResponseEntity.ok(service.getPersonalDataConfirmList(key, fromDate, toDate));
    }

    /** Phiếu xác nhận của 1 hoặc nhiều nhân viên (personIds = "a,b,c") - dùng cho xem chi tiết và in. */
    @GetMapping("/api/personalDataConfirm/details")
    @ResponseBody
    public ResponseEntity<List<SyPersonalDataConfirmDto>> getPersonalDataConfirmDetails(
            @RequestParam("personIds") String personIds) {
        List<String> ids = Arrays.stream(personIds.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .collect(Collectors.toList());
        return ResponseEntity.ok(service.getPersonalDataConfirmDetails(ids));
    }

    // ===================== Hỗ trợ =====================

    @ExceptionHandler(MethodArgumentNotValidException.class)
    @ResponseBody
    public ResponseEntity<Map<String, Object>> handleValidationException(MethodArgumentNotValidException e) {
        log.warn("Dữ liệu không hợp lệ: {}", e.getMessage());
        List<String> errors = e.getBindingResult().getFieldErrors().stream()
                .map(err -> err.getField() + ": " + err.getDefaultMessage())
                .collect(Collectors.toList());
        Map<String, Object> response = fail("alert.message.add_fail", String.join("; ", errors));
        response.put("errors", errors);
        return ResponseEntity.badRequest().body(response);
    }

    private static Map<String, Object> ok(String messageKey) {
        Map<String, Object> result = new HashMap<>();
        result.put("success", true);
        result.put("messageKey", messageKey);
        return result;
    }

    private static Map<String, Object> fail(String messageKey, String message) {
        Map<String, Object> result = new HashMap<>();
        result.put("success", false);
        result.put("messageKey", messageKey);
        result.put("message", message);
        return result;
    }
}
