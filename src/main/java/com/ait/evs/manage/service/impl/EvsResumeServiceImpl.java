package com.ait.evs.manage.service.impl;

import com.ait.ess.empinfo.dto.EssFileDto;
import com.ait.ess.empinfo.mapper.EssFileMapper;
import com.ait.evs.manage.dto.EvsResumeDto;
import com.ait.evs.manage.dto.EvsResumeFileDto;
import com.ait.evs.manage.mapper.EvsResumeMapper;
import com.ait.evs.manage.service.EvsResumeService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.UUID;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class EvsResumeServiceImpl implements EvsResumeService {

    private static final Logger log = LoggerFactory.getLogger(EvsResumeServiceImpl.class);

    /** APPLY_TYPE của ESS_FILE cho file đính kèm đợt đánh giá (giữ như bản cũ). */
    private static final String FILE_APPLY_TYPE = "EVS_RESUME";
    private static final long MAX_FILE_SIZE = 20L * 1024 * 1024;

    @Autowired
    private EvsResumeMapper mapper;

    @Autowired
    private EssFileMapper essFileMapper;

    @Value("${app.file.upload.path:D:/source/VHR/HAE_HR/resources/fileUpload}")
    private String fileUploadPath;

    @Override
    public List<EvsResumeDto> getList(EvsResumeDto params) {
        try {
            return mapper.selectList(params);
        } catch (Exception e) {
            log.error("Lỗi khi lấy danh sách đánh giá: {}", e.getMessage(), e);
            throw e;
        }
    }

    @Override
    public EvsResumeDto getOne(String seq) {
        try {
            return mapper.selectOne(seq);
        } catch (Exception e) {
            log.error("Lỗi khi lấy chi tiết đánh giá {}: {}", seq, e.getMessage(), e);
            throw e;
        }
    }

    @Override
    @Transactional
    public void save(EvsResumeDto dto) {
        try {
            if (dto.getSeq() == null || dto.getSeq().isEmpty()) {
                String seq = mapper.getNextSeq();
                dto.setSeq(seq);
                mapper.insert(dto);
                log.info("Thêm mới đánh giá: seq={}", seq);
            } else {
                mapper.update(dto);
                log.info("Cập nhật đánh giá: seq={}", dto.getSeq());
            }
            if (dto.getCopyObject() != null && !dto.getCopyObject().isEmpty()) {
                Map<String, Object> procParams = new HashMap<>();
                procParams.put("seq", dto.getSeq());
                mapper.callInitEvsParam(procParams);
                String message = (String) procParams.get("message");
                log.info("PR_INIT_EVS_PARAM seq={} message={}", dto.getSeq(), message);
                if (message != null && !message.isEmpty() && !message.equalsIgnoreCase("OK")) {
                    throw new RuntimeException(message);
                }
            }
        } catch (Exception e) {
            log.error("Lỗi khi lưu đánh giá: {}", e.getMessage(), e);
            throw e;
        }
    }

    @Override
    @Transactional
    public void delete(String seq) {
        try {
            mapper.delete(seq);
            log.info("Xóa đánh giá: seq={}", seq);
        } catch (Exception e) {
            log.error("Lỗi khi xóa đánh giá {}: {}", seq, e.getMessage(), e);
            throw e;
        }
    }

    @Override
    public List<EvsResumeDto> getEvsResumeList(EvsResumeDto params) {
        try {
            return mapper.selectEvsResumeList(params);
        } catch (Exception e) {
            log.error("Lỗi khi lấy danh sách đánh giá: {}", e.getMessage(), e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<EvsResumeFileDto> getFiles(String seq) {
        try {
            return mapper.selectResumeFiles(seq);
        } catch (Exception e) {
            log.error("Lỗi lấy file đính kèm đợt đánh giá seq={}", seq, e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void uploadFile(String seq, MultipartFile file) {
        if (seq == null || seq.isEmpty()) {
            throw new IllegalArgumentException("Vui lòng lưu thông tin trước khi đính kèm file.");
        }
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Vui lòng chọn file.");
        }
        if (file.getSize() > MAX_FILE_SIZE) {
            throw new IllegalArgumentException("File vượt quá dung lượng cho phép (20MB).");
        }
        String rawName = file.getOriginalFilename();
        String originalName = StringUtils.getFilename(StringUtils.cleanPath(rawName != null ? rawName : "file"));
        int dotIdx = originalName == null ? -1 : originalName.lastIndexOf('.');
        String ext = dotIdx >= 0 ? originalName.substring(dotIdx) : "";
        String storedName = UUID.randomUUID().toString() + ext;
        log.info("Upload file đính kèm đợt đánh giá seq={}: {} -> {}", seq, originalName, storedName);
        try {
            Path uploadDir = Paths.get(fileUploadPath);
            if (!Files.exists(uploadDir)) {
                Files.createDirectories(uploadDir);
            }
            try (InputStream in = file.getInputStream()) {
                Files.copy(in, uploadDir.resolve(storedName), StandardCopyOption.REPLACE_EXISTING);
            }
            EssFileDto dto = new EssFileDto();
            dto.setApplyNo(seq);
            dto.setApplyType(FILE_APPLY_TYPE);
            dto.setFileUrl(storedName);
            dto.setFileName(originalName);
            essFileMapper.insertEssFile(dto);
        } catch (IOException e) {
            log.error("Lỗi lưu file đính kèm đợt đánh giá seq={} file={}", seq, originalName, e);
            throw new IllegalStateException("Không lưu được file", e);
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void deleteFiles(String seq, List<String> fileNos) {
        log.info("Xóa file đính kèm đợt đánh giá seq={} fileNos={}", seq, fileNos);
        try {
            if (fileNos == null) return;
            for (String fileNo : fileNos) {
                mapper.deactivateResumeFile(seq, fileNo);
            }
        } catch (Exception e) {
            log.error("Lỗi xóa file đính kèm đợt đánh giá seq={} fileNos={}", seq, fileNos, e);
            throw e;
        }
    }
}
