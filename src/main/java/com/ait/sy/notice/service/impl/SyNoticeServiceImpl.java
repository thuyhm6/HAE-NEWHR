package com.ait.sy.notice.service.impl;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import com.ait.ess.empinfo.dto.EssFileDto;
import com.ait.ess.empinfo.mapper.EssFileMapper;
import com.ait.exception.BusinessException;
import com.ait.exception.ValidationException;
import com.ait.sy.notice.dto.SyFeedbackComplaintDto;
import com.ait.sy.notice.dto.SyFeedbackComplaintSaveRequest;
import com.ait.sy.notice.dto.SyNoticeDto;
import com.ait.sy.notice.dto.SyNoticeSaveRequest;
import com.ait.sy.notice.dto.SyPersonalDataConfirmDto;
import com.ait.sy.notice.mapper.SyNoticeMapper;
import com.ait.sy.notice.service.SyNoticeService;

/**
 * Port NoticeManageSerImpl (dự án cũ): thông báo (NOTICE_INFO + ESS_FILE 'notice'),
 * góp ý/khiếu nại (SY_FEEDBACK), xác nhận đồng ý xử lý dữ liệu cá nhân (SY_USER).
 */
@Service
public class SyNoticeServiceImpl implements SyNoticeService {

    private static final Logger log = LoggerFactory.getLogger(SyNoticeServiceImpl.class);

    /** APPLY_TYPE file đính kèm thông báo - giữ nguyên giá trị bản cũ (importFile?applyType=notice). */
    private static final String NOTICE_FILE_TYPE = "notice";
    private static final long MAX_FILE_SIZE = 20L * 1024 * 1024;
    /** Giới hạn số phiếu in 1 lần - tránh câu IN quá 1000 phần tử của Oracle. */
    private static final int MAX_PRINT_PERSONS = 1000;

    @Value("${app.file.upload.path:D:/source/VHR/HAE_HR/resources/fileUpload}")
    private String fileUploadPath;

    /** Nhóm quyền super user - cùng cấu hình HrmHomeServiceImpl (AuthorityUtil.SUPER_USER bản cũ). */
    @Value("${authority.super.user:00001}")
    private String superUserRoles;

    @Autowired
    private SyNoticeMapper mapper;

    @Autowired
    private EssFileMapper essFileMapper;

    // ===================== Thông báo =====================

    @Override
    @Transactional(readOnly = true)
    public List<SyNoticeDto> getNoticeList(String title, String content, String fromDate, String toDate,
                                           boolean activeOnly) {
        log.info("Tra cứu thông báo title={}, content={}, fromDate={}, toDate={}, activeOnly={}",
                title, content, fromDate, toDate, activeOnly);
        try {
            return mapper.selectNoticeList(trim(title), trim(content), trim(fromDate), trim(toDate),
                    activeOnly, isSuperUser());
        } catch (Exception e) {
            log.error("Lỗi tra cứu thông báo", e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public SyNoticeDto getNotice(String id) throws BusinessException {
        log.info("Xem chi tiết thông báo id={}", id);
        try {
            SyNoticeDto notice = mapper.selectNoticeById(id);
            if (notice == null) {
                throw new BusinessException("dashboard.notice.notFound", "Không tìm thấy thông báo.");
            }
            notice.setFileList(mapper.selectNoticeFiles(id));
            return notice;
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            log.error("Lỗi lấy chi tiết thông báo id={}", id, e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void saveNotice(SyNoticeSaveRequest request) {
        boolean isNew = !StringUtils.hasText(request.getId());
        log.info("{} thông báo id={}, title={}", isNew ? "Thêm" : "Sửa", request.getId(), request.getTitle());
        try {
            request.setTitle(request.getTitle().trim());
            if (isNew) {
                String id = mapper.selectNoticeSeq();
                mapper.insertNotice(id, request);
                request.setId(id);
            } else {
                mapper.updateNotice(request);
            }
        } catch (Exception e) {
            log.error("Lỗi lưu thông báo id={}", request.getId(), e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int deleteNotices(List<String> ids) {
        log.info("Xóa thông báo ids={}", ids);
        try {
            int count = 0;
            for (String id : ids) {
                if (!StringUtils.hasText(id)) {
                    continue;
                }
                count += mapper.deleteNotice(id.trim());
                mapper.deactivateNoticeFilesByNotice(id.trim());
            }
            return count;
        } catch (Exception e) {
            log.error("Lỗi xóa thông báo ids={}", ids, e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void uploadNoticeFile(String id, MultipartFile file) throws ValidationException, BusinessException {
        if (!StringUtils.hasText(id)) {
            throw new ValidationException("dashboard.notice.notFound", "Không tìm thấy thông báo.");
        }
        if (file == null || file.isEmpty()) {
            throw new ValidationException("js.upload.msg.selectFile", "Vui lòng chọn file");
        }
        if (file.getSize() > MAX_FILE_SIZE) {
            throw new ValidationException("common.fileTooLarge", "File vượt quá dung lượng cho phép (20MB)");
        }
        if (mapper.selectNoticeById(id) == null) {
            throw new BusinessException("dashboard.notice.notFound", "Không tìm thấy thông báo.");
        }
        String rawName = file.getOriginalFilename();
        String originalName = StringUtils.cleanPath(rawName != null ? rawName : "file");
        int slashIdx = Math.max(originalName.lastIndexOf('/'), originalName.lastIndexOf('\\'));
        if (slashIdx >= 0) {
            originalName = originalName.substring(slashIdx + 1);
        }
        int dotIdx = originalName.lastIndexOf('.');
        String ext = dotIdx >= 0 ? originalName.substring(dotIdx) : "";
        String storedName = UUID.randomUUID().toString() + ext;
        log.info("Upload file thông báo id={}: {} -> {}", id, originalName, storedName);
        try {
            Path uploadDir = Paths.get(fileUploadPath);
            if (!Files.exists(uploadDir)) {
                Files.createDirectories(uploadDir);
            }
            try (InputStream in = file.getInputStream()) {
                Files.copy(in, uploadDir.resolve(storedName), StandardCopyOption.REPLACE_EXISTING);
            }
            EssFileDto dto = new EssFileDto();
            dto.setApplyNo(id);
            dto.setApplyType(NOTICE_FILE_TYPE);
            dto.setFileUrl(storedName);
            dto.setFileName(originalName);
            essFileMapper.insertEssFile(dto);
        } catch (IOException e) {
            log.error("Lỗi lưu file thông báo id={}, file={}", id, originalName, e);
            throw new IllegalStateException("Không lưu được file", e);
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void deleteNoticeFiles(List<String> fileNos) {
        log.info("Xóa file thông báo fileNos={}", fileNos);
        try {
            for (String fileNo : fileNos) {
                if (StringUtils.hasText(fileNo)) {
                    mapper.deactivateNoticeFile(fileNo.trim());
                }
            }
        } catch (Exception e) {
            log.error("Lỗi xóa file thông báo fileNos={}", fileNos, e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void addVideoView() {
        log.info("Ghi lượt xem video thông báo");
        try {
            mapper.insertVideoView();
        } catch (Exception e) {
            log.error("Lỗi ghi lượt xem video thông báo", e);
            throw e;
        }
    }

    // ===================== Góp ý / khiếu nại =====================

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void addFeedback(SyFeedbackComplaintSaveRequest request) {
        log.info("Gửi góp ý/khiếu nại type={}, title={}", request.getFeedbackType(), request.getTitle());
        try {
            mapper.insertFeedback(request.getFeedbackType().trim(), request.getTitle().trim(),
                    request.getContent().trim());
        } catch (Exception e) {
            log.error("Lỗi gửi góp ý/khiếu nại", e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<SyFeedbackComplaintDto> getFeedbackList(String title, String feedbackType, String fromDate,
                                                        String toDate) {
        log.info("Tra cứu góp ý/khiếu nại title={}, type={}, fromDate={}, toDate={}",
                title, feedbackType, fromDate, toDate);
        try {
            return mapper.selectFeedbackList(trim(title), trim(feedbackType), trim(fromDate), trim(toDate));
        } catch (Exception e) {
            log.error("Lỗi tra cứu góp ý/khiếu nại", e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public SyFeedbackComplaintDto getFeedback(String id) throws BusinessException {
        log.info("Xem chi tiết góp ý/khiếu nại id={}", id);
        try {
            SyFeedbackComplaintDto dto = mapper.selectFeedbackById(id);
            if (dto == null) {
                throw new BusinessException("common.noData", "Không tìm thấy dữ liệu.");
            }
            return dto;
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            log.error("Lỗi lấy chi tiết góp ý/khiếu nại id={}", id, e);
            throw e;
        }
    }

    // ===================== Xác nhận dữ liệu cá nhân =====================

    @Override
    @Transactional(readOnly = true)
    public List<SyPersonalDataConfirmDto> getPersonalDataConfirmList(String key, String fromDate, String toDate) {
        log.info("Tra cứu xác nhận DLCN key={}, fromDate={}, toDate={}", key, fromDate, toDate);
        try {
            return mapper.selectPersonalDataConfirmList(trim(key), trim(fromDate), trim(toDate));
        } catch (Exception e) {
            log.error("Lỗi tra cứu xác nhận DLCN", e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<SyPersonalDataConfirmDto> getPersonalDataConfirmDetails(List<String> personIds) {
        Set<String> ids = new LinkedHashSet<>();
        if (personIds != null) {
            for (String id : personIds) {
                if (StringUtils.hasText(id)) {
                    ids.add(id.trim());
                }
            }
        }
        log.info("Lấy phiếu xác nhận DLCN cho {} nhân viên", ids.size());
        if (ids.isEmpty()) {
            return Collections.emptyList();
        }
        try {
            List<String> idList = new ArrayList<>(ids);
            if (idList.size() > MAX_PRINT_PERSONS) {
                idList = idList.subList(0, MAX_PRINT_PERSONS);
            }
            // Giữ đúng thứ tự các dòng đã chọn như vòng lặp getPersonalDataConfirmDetailList bản cũ.
            Map<String, SyPersonalDataConfirmDto> byId = new LinkedHashMap<>();
            for (SyPersonalDataConfirmDto dto : mapper.selectPersonalDataConfirmDetails(idList)) {
                byId.put(dto.getPersonId(), dto);
            }
            List<SyPersonalDataConfirmDto> result = new ArrayList<>();
            for (String id : idList) {
                SyPersonalDataConfirmDto dto = byId.get(id);
                if (dto != null) {
                    result.add(dto);
                }
            }
            return result;
        } catch (Exception e) {
            log.error("Lỗi lấy phiếu xác nhận DLCN personIds={}", ids, e);
            throw e;
        }
    }

    // ===================== Hỗ trợ =====================

    private boolean isSuperUser() {
        List<String> roles = new ArrayList<>();
        if (superUserRoles != null) {
            for (String r : Arrays.asList(superUserRoles.split(","))) {
                if (StringUtils.hasText(r)) {
                    roles.add(r.trim());
                }
            }
        }
        return !roles.isEmpty() && mapper.countUserRoleGroups(roles) > 0;
    }

    private static String trim(String value) {
        return value == null ? null : value.trim();
    }
}
