package com.ait.hrm.empinfo.service.impl;

import com.ait.ess.empinfo.dto.EssFileDto;
import com.ait.ess.empinfo.mapper.EssFileMapper;
import com.ait.exception.BusinessException;
import com.ait.exception.ValidationException;
import com.ait.hrm.empinfo.dto.TempEmpInfoDto;
import com.ait.hrm.empinfo.dto.TempEmpInfoSaveRequest;
import com.ait.hrm.empinfo.mapper.HrTempEmpInfoMapper;
import com.ait.hrm.empinfo.service.HrTempEmpInfoService;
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
import java.util.List;
import java.util.UUID;

@Service
public class HrTempEmpInfoServiceImpl implements HrTempEmpInfoService {

    private static final Logger log = LoggerFactory.getLogger(HrTempEmpInfoServiceImpl.class);

    /** APPLY_TYPE của file đính kèm - giống EmpInfoDaoImpl#insertSpecialMatter bản cũ. */
    private static final String FILE_APPLY_TYPE = "hrSpecialMatter";
    private static final long MAX_FILE_SIZE = 20L * 1024 * 1024;

    @Autowired
    private HrTempEmpInfoMapper mapper;

    @Autowired
    private EssFileMapper essFileMapper;

    @Value("${app.file.upload.path:D:/source/VHR/HAE_HR/resources/fileUpload}")
    private String fileUploadPath;

    @Override
    @Transactional(readOnly = true)
    public List<TempEmpInfoDto> getList(TempEmpInfoDto params) {
        log.info("Tra cuu su viec dac biet: keyword={}, deptNo={}, inforDisCode={}, {} ~ {}", params.getKeyword(),
                params.getDeptNo(), params.getSearchInforDisCode(), params.getSearchStartDate(),
                params.getSearchEndDate());
        try {
            return mapper.selectList(params);
        } catch (Exception e) {
            log.error("Loi tra cuu su viec dac biet", e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public TempEmpInfoDto getDetail(String specialNo) throws BusinessException {
        log.info("Lay chi tiet su viec dac biet specialNo={}", specialNo);
        try {
            TempEmpInfoDto dto = mapper.selectBySpecialNo(specialNo);
            if (dto == null) {
                throw new BusinessException("TEMP_EMP_NOT_FOUND", "Không tìm thấy dữ liệu");
            }
            return dto;
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            log.error("Loi lay chi tiet su viec dac biet specialNo={}", specialNo, e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public String save(TempEmpInfoSaveRequest request) throws BusinessException {
        boolean isNew = !StringUtils.hasText(request.getSpecialNo());
        log.info("{} su viec dac biet specialNo={}, personId={}, inforDisCode={}", isNew ? "Them" : "Sua",
                request.getSpecialNo(), request.getPersonId(), request.getInforDisCode());
        try {
            if (isNew) {
                request.setSpecialNo(mapper.selectNextSpecialNo());
                mapper.insert(request);
            } else if (mapper.update(request) == 0) {
                throw new BusinessException("TEMP_EMP_NOT_FOUND", "Không tìm thấy dữ liệu");
            }
            return request.getSpecialNo();
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            log.error("Loi luu su viec dac biet specialNo={}", request.getSpecialNo(), e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int delete(List<String> specialNos) {
        log.info("Xoa su viec dac biet specialNos={}", specialNos);
        try {
            int count = 0;
            for (String no : specialNos) {
                if (StringUtils.hasText(no)) {
                    count += mapper.softDelete(no.trim());
                }
            }
            return count;
        } catch (Exception e) {
            log.error("Loi xoa su viec dac biet specialNos={}", specialNos, e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void uploadFile(String specialNo, MultipartFile file) throws ValidationException, BusinessException {
        if (!StringUtils.hasText(specialNo)) {
            throw new ValidationException("TEMP_EMP_FILE", "Vui lòng lưu thông tin trước khi đính kèm file.");
        }
        if (file == null || file.isEmpty()) {
            throw new ValidationException("TEMP_EMP_FILE", "Vui lòng chọn file.");
        }
        if (file.getSize() > MAX_FILE_SIZE) {
            throw new ValidationException("TEMP_EMP_FILE", "File vượt quá dung lượng cho phép (20MB).");
        }
        String rawName = file.getOriginalFilename();
        String originalName = StringUtils.getFilename(StringUtils.cleanPath(rawName != null ? rawName : "file"));
        int dotIdx = originalName == null ? -1 : originalName.lastIndexOf('.');
        String ext = dotIdx >= 0 ? originalName.substring(dotIdx) : "";
        String storedName = UUID.randomUUID().toString() + ext;
        log.info("Upload file su viec dac biet specialNo={}: {} -> {}", specialNo, originalName, storedName);
        try {
            Path uploadDir = Paths.get(fileUploadPath);
            if (!Files.exists(uploadDir)) {
                Files.createDirectories(uploadDir);
            }
            try (InputStream in = file.getInputStream()) {
                Files.copy(in, uploadDir.resolve(storedName), StandardCopyOption.REPLACE_EXISTING);
            }
            EssFileDto dto = new EssFileDto();
            dto.setApplyNo(specialNo);
            dto.setApplyType(FILE_APPLY_TYPE);
            dto.setFileUrl(storedName);
            dto.setFileName(originalName);
            essFileMapper.insertEssFile(dto);
        } catch (IOException e) {
            log.error("Loi luu file su viec dac biet specialNo={} file={}", specialNo, originalName, e);
            throw new BusinessException("TEMP_EMP_FILE", "Không lưu được file", e);
        }
    }
}
